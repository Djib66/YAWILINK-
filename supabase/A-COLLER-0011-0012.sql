-- Yawilink : mises à jour 0011 et 0012 à coller dans Supabase > SQL Editor > Run.
-- Sans danger si on l'exécute deux fois. Ne supprime aucune donnée.

create table if not exists public.codes_service (
  requete_id uuid primary key references public.requetes(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{4}$'),
  essais smallint not null default 0,
  bloque_jusqua timestamptz,
  created_at timestamptz not null default now()
);
alter table public.codes_service enable row level security; -- aucun accès direct : seulement par les fonctions

alter table public.requetes
  add column if not exists code_valide_le timestamptz,
  add column if not exists client_pos_lat double precision,
  add column if not exists client_pos_lng double precision,
  add column if not exists client_pos_le timestamptz;

create or replace function public.nouveau_code_service()
returns text language sql volatile as $$
  select lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 10000)::text, 4, '0');
$$;

create or replace function public.creer_code_service()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.etape in ('acceptee', 'en_route') and new.code_valide_le is null then
    insert into codes_service (requete_id, code) values (new.id, nouveau_code_service())
    on conflict (requete_id) do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_creer_code_service on public.requetes;
create trigger trg_creer_code_service after insert or update of etape on public.requetes
for each row execute function public.creer_code_service();

insert into public.codes_service (requete_id, code)
select id, public.nouveau_code_service() from public.requetes
where etape in ('acceptee', 'en_route', 'arrive') and arrivee_confirmee_le is null
on conflict (requete_id) do nothing;

create or replace function public.mon_code_service(p_id uuid)
returns text language plpgsql stable security definer set search_path = public as $$
declare v_role text;
begin
  v_role := role_mission(p_id);
  if coalesce(v_role, '') not in ('client', 'admin') then return null; end if;
  if exists (select 1 from requetes where id = p_id and code_valide_le is not null) then return null; end if;
  return (select code from codes_service where requete_id = p_id);
end $$;
revoke execute on function public.mon_code_service from public, anon;
grant execute on function public.mon_code_service to authenticated;

create or replace function public.valider_code_service(p_id uuid, p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare r requetes; c codes_service; v_nom text;
begin
  r := ma_mission(p_id);
  if r.code_valide_le is not null then return 'ok'; end if;
  if r.etape not in ('acceptee', 'en_route', 'arrive') then raise exception 'Action impossible à cette étape'; end if;
  select * into c from codes_service where requete_id = p_id for update;
  if not found then raise exception 'Aucun code pour cette mission'; end if;
  if c.bloque_jusqua is not null and c.bloque_jusqua > now() then return 'bloque'; end if;

  if trim(coalesce(p_code, '')) <> c.code then
    update codes_service set essais = case when essais + 1 >= 5 then 0 else essais + 1 end,
      bloque_jusqua = case when essais + 1 >= 5 then now() + interval '10 minutes' else null end
    where requete_id = p_id;
    if c.essais + 1 >= 5 then
      select nom into v_nom from prestataires where id = r.prestataire_id;
      perform notifier_admins('Code de service : 5 erreurs', coalesce(v_nom, 'Un prestataire') || ' a saisi 5 codes faux. Saisie bloquée 10 minutes.', '/admin');
      insert into mission_evenements (requete_id, etape) values (p_id, 'code_bloque');
      return 'bloque';
    end if;
    return 'faux:' || (5 - (c.essais + 1));
  end if;

  update codes_service set essais = 0, bloque_jusqua = null where requete_id = p_id;
  update requetes set
    etape = case when etape in ('acceptee', 'en_route') then 'arrive' else etape end,
    arrivee_le = coalesce(arrivee_le, now()),
    arrivee_confirmee_le = coalesce(arrivee_confirmee_le, now()),
    code_valide_le = now(),
    depart_le = coalesce(depart_le, now()),
    presta_lat = null, presta_lng = null
  where id = p_id;
  insert into mission_evenements (requete_id, etape) values (p_id, 'code_valide');
  perform notifier(r.client_user_id, 'Service commencé', 'Le prestataire a saisi votre code : le service a commencé.', '/mes-demandes/' || p_id);
  return 'ok';
end $$;
revoke execute on function public.valider_code_service from public, anon;
grant execute on function public.valider_code_service to authenticated;

create or replace function public.suivre_mission()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_metier text; v_presta_user uuid; v_presta_nom text;
  v_client text := '/mes-demandes/' || new.id;
  v_pro text := '/pro/mission/' || new.id;
begin
  select nom into v_metier from metiers where slug = new.metier_slug;
  select user_id, nom into v_presta_user, v_presta_nom from prestataires where id = new.prestataire_id;

  if tg_op = 'INSERT' then
    insert into mission_evenements (requete_id, etape) values (new.id, 'recue');
    perform notifier_admins('Nouvelle demande · ' || v_metier, left(new.description, 140), '/admin');
    return new;
  end if;

  if new.etape is distinct from old.etape and new.etape is not null then
    insert into mission_evenements (requete_id, etape) values (new.id, new.etape);
    case new.etape
      when 'a_accepter' then
        perform notifier(v_presta_user, 'Nouvelle mission · ' || v_metier, left(new.description, 140), v_pro);
      when 'acceptee' then
        perform notifier(new.client_user_id, 'Prestataire trouvé', v_presta_nom || ' a accepté votre demande. Votre code de service est dans l''application.', v_client);
      when 'en_route' then
        perform notifier(new.client_user_id, 'Le prestataire a bougé', v_presta_nom || ' est en route. Suivez-le sur la carte.', v_client);
      when 'arrive' then
        if new.code_valide_le is null then
          perform notifier(new.client_user_id, 'Le prestataire dit être arrivé', 'Donnez-lui votre code de service pour commencer.', v_client);
        end if;
      when 'diagnostic_fait' then
        if old.etape <> 'devis_a_valider' then
          perform notifier(new.client_user_id, 'Diagnostic fait', 'Le prestataire prépare votre devis.', v_client);
        end if;
      when 'devis_a_valider' then
        perform notifier_admins('Devis à valider · ' || v_metier,
          v_presta_nom || ' : ' || to_char(new.montant_prestataire, 'FM999G999G999G999') || ' GNF. Ajoutez les frais Yawilink.', '/admin');
      when 'devis_envoye' then
        perform notifier(new.client_user_id, 'Votre devis est prêt',
          'Montant : ' || to_char(new.montant_total, 'FM999G999G999G999') || ' GNF. Acceptez-le pour lancer les travaux.', v_client);
        perform notifier(v_presta_user, 'Devis envoyé au client', 'Yawilink a validé votre devis. En attente de la réponse du client.', v_pro);
      when 'devis_accepte' then
        perform notifier(v_presta_user, 'Devis accepté', 'Le client a accepté votre devis. Vous pouvez commencer.', v_pro);
      when 'devis_refuse' then
        perform notifier(v_presta_user, 'Devis refusé', 'Le client a refusé le devis. Modifiez-le ou écrivez-lui.', v_pro);
        perform notifier_admins('Devis refusé · ' || v_metier, v_presta_nom, '/admin');
      when 'travaux' then
        perform notifier(new.client_user_id, 'Travaux commencés', v_presta_nom || ' a commencé les travaux.', v_client);
      when 'facturee' then
        perform notifier(new.client_user_id, 'Travaux terminés · votre facture',
          'Facture ' || new.facture_numero || ' de ' || to_char(new.montant_total, 'FM999G999G999G999') || ' GNF.', v_client);
      else null;
    end case;
  end if;

  if old.prestataire_id is not null and new.prestataire_id is null and new.statut = 'en_traitement' then
    perform notifier_admins('Mission refusée · ' || v_metier, coalesce(right(new.note_admin, 140), ''), '/admin');
  end if;
  return new;
end $$;

create or replace function public.maj_position_client(p_id uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then return; end if;
  update requetes set client_pos_lat = p_lat, client_pos_lng = p_lng, client_pos_le = now()
  where id = p_id and client_user_id = auth.uid() and etape in ('acceptee', 'en_route', 'arrive') and statut <> 'annulee';
end $$;
revoke execute on function public.maj_position_client from public, anon;
grant execute on function public.maj_position_client to authenticated;

create or replace function public.effacer_positions()
returns trigger language plpgsql as $$
begin
  if new.etape is distinct from old.etape and new.etape not in ('acceptee', 'en_route', 'arrive') then
    new.client_pos_lat := null; new.client_pos_lng := null;
  end if;
  return new;
end $$;
drop trigger if exists trg_effacer_positions on public.requetes;
create trigger trg_effacer_positions before update of etape on public.requetes
for each row execute function public.effacer_positions();

alter table public.profils
  add column if not exists afficher_en_ligne boolean not null default true,
  add column if not exists partager_position boolean not null default true,
  add column if not exists notif_nouveautes boolean not null default false;

create or replace function public.signaler_presence()
returns void language sql security definer set search_path = public as $$
  update prestataires set derniere_activite = now()
  where user_id = auth.uid()
    and coalesce((select afficher_en_ligne from profils where user_id = auth.uid()), true);
$$;
revoke execute on function public.signaler_presence from public, anon;
grant execute on function public.signaler_presence to authenticated;

create or replace function public.mes_donnees()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'compte', (select jsonb_build_object('email', email, 'telephone', phone, 'cree_le', created_at) from auth.users where id = auth.uid()),
    'profil', (select to_jsonb(p) from profils p where p.user_id = auth.uid()),
    'prestataire', (select to_jsonb(p) - 'user_id' from prestataires p where p.user_id = auth.uid()),
    'services', (select jsonb_agg(to_jsonb(s)) from services_prestataire s join prestataires p on p.id = s.prestataire_id where p.user_id = auth.uid()),
    'demandes', (select jsonb_agg(to_jsonb(r) - 'client_token' order by r.created_at) from requetes r where r.client_user_id = auth.uid()),
    'messages', (select jsonb_agg(jsonb_build_object('texte', m.texte, 'le', m.created_at)) from messages m where m.auteur_id = auth.uid()),
    'notifications', (select jsonb_agg(jsonb_build_object('titre', n.titre, 'texte', n.texte, 'le', n.created_at)) from notifications n where n.user_id = auth.uid()),
    'exporte_le', now()
  );
$$;
revoke execute on function public.mes_donnees from public, anon;
grant execute on function public.mes_donnees to authenticated;

create table if not exists public.suppressions_compte (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  motif text check (char_length(motif) <= 500),
  created_at timestamptz not null default now()
);
alter table public.suppressions_compte enable row level security;
drop policy if exists "admin voit suppressions" on public.suppressions_compte;
create policy "admin voit suppressions" on public.suppressions_compte for select using (public.is_admin());

create or replace function public.supprimer_mon_compte(p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Non connecté'; end if;
  if exists (select 1 from admins where user_id = v) then raise exception 'Un administrateur ne peut pas supprimer son compte ici'; end if;
  insert into suppressions_compte (user_id, motif) values (v, left(p_motif, 500));
  update prestataires set statut = 'suspendu', disponible = false where user_id = v;
  update requetes set client_nom = null, client_pos_lat = null, client_pos_lng = null where client_user_id = v;
  delete from notifications where user_id = v;
  delete from profils where user_id = v;
  if exists (select 1 from prestataires where user_id = v) then
    perform notifier_admins('Suppression de compte demandée', 'Un prestataire demande la suppression de son compte. Son profil est masqué.', '/admin');
  else
    perform notifier_admins('Compte supprimé', 'Un client a supprimé son compte.', '/admin');
    delete from auth.users where id = v;
  end if;
end $$;
revoke execute on function public.supprimer_mon_compte from public, anon;
grant execute on function public.supprimer_mon_compte to authenticated;

create table if not exists public.visites (
  id bigint generated always as identity primary key,
  page text not null check (char_length(page) <= 200),
  origine text check (char_length(origine) <= 200),
  appareil text check (appareil in ('telephone', 'tablette', 'ordinateur')),
  visiteur text check (char_length(visiteur) <= 40),   -- identifiant au hasard, gardé le temps de l'onglet
  connecte boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists visites_date_idx on public.visites (created_at desc);
alter table public.visites enable row level security;
drop policy if exists "admin voit visites" on public.visites;
create policy "admin voit visites" on public.visites for select using (public.is_admin());

create or replace function public.compter_visite(p_page text, p_origine text default null, p_appareil text default null, p_visiteur text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_page is null or p_page !~ '^/' then return; end if;
  if p_visiteur is not null and exists (
    select 1 from visites where visiteur = p_visiteur and page = left(p_page, 200) and created_at > now() - interval '30 seconds'
  ) then return; end if;
  insert into visites (page, origine, appareil, visiteur, connecte)
  values (left(p_page, 200), nullif(left(p_origine, 200), ''),
          case when p_appareil in ('telephone', 'tablette', 'ordinateur') then p_appareil end,
          left(p_visiteur, 40), auth.uid() is not null);
end $$;
grant execute on function public.compter_visite to anon, authenticated;

create or replace function public.statistiques_visites(p_jours integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare d timestamptz := date_trunc('day', now()) - make_interval(days => greatest(1, least(p_jours, 365)) - 1);
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe Yawilink'; end if;
  return jsonb_build_object(
    'aujourdhui', (select jsonb_build_object('vues', count(*), 'visiteurs', count(distinct visiteur)) from visites where created_at >= date_trunc('day', now())),
    'periode', (select jsonb_build_object('vues', count(*), 'visiteurs', count(distinct visiteur)) from visites where created_at >= d),
    'jours', (select coalesce(jsonb_agg(jsonb_build_object('jour', j, 'vues', coalesce(v.vues, 0), 'visiteurs', coalesce(v.visiteurs, 0)) order by j), '[]'::jsonb)
              from generate_series(d, date_trunc('day', now()), interval '1 day') j
              left join (select date_trunc('day', created_at) jour, count(*) vues, count(distinct visiteur) visiteurs
                         from visites where created_at >= d group by 1) v on v.jour = j),
    'pages', (select coalesce(jsonb_agg(x order by x.vues desc), '[]'::jsonb) from
              (select page, count(*) vues from visites where created_at >= d group by page order by count(*) desc limit 10) x),
    'origines', (select coalesce(jsonb_agg(x order by x.vues desc), '[]'::jsonb) from
              (select coalesce(origine, 'Accès direct') origine, count(*) vues from visites where created_at >= d group by 1 order by count(*) desc limit 8) x),
    'appareils', (select coalesce(jsonb_agg(x order by x.vues desc), '[]'::jsonb) from
              (select coalesce(appareil, 'inconnu') appareil, count(*) vues from visites where created_at >= d group by 1) x)
  );
end $$;
revoke execute on function public.statistiques_visites from public, anon;
grant execute on function public.statistiques_visites to authenticated;

create or replace function public.nettoyer_visites()
returns void language sql security definer set search_path = public as $$
  delete from visites where created_at < now() - interval '13 months';
$$;
revoke execute on function public.nettoyer_visites from public, anon;
grant execute on function public.nettoyer_visites to authenticated;

alter table public.profils
  add column if not exists email text check (char_length(email) <= 120),
  add column if not exists quartier text check (char_length(quartier) <= 80),
  add column if not exists photo_url text;
