-- Yawilink — tout dans l'application : compte client, étapes en direct, messagerie, notifications
-- À exécuter dans Supabase › SQL Editor après 0005_missions.sql.
-- IMPORTANT : activer Supabase › Authentication › Sign In / Providers › « Allow anonymous sign-ins ».
--   Le client reçoit ainsi un compte automatique (sans formulaire) dès sa première demande.
--
-- Étapes d'une mission :
--   a_accepter → acceptee → en_route → arrive → diagnostic_fait → devis_envoye → devis_accepte (ou devis_refuse)
--   → travaux → facturee

-- ============ Compte client et nouvelles étapes ============
alter table public.requetes
  add column if not exists client_user_id uuid references auth.users(id) on delete set null,
  add column if not exists presta_lat double precision,
  add column if not exists presta_lng double precision,
  add column if not exists presta_pos_le timestamptz,
  add column if not exists depart_le timestamptz,
  add column if not exists arrivee_le timestamptz,
  add column if not exists travaux_le timestamptz;
create index if not exists requetes_client_idx on public.requetes (client_user_id, created_at desc);

alter table public.requetes drop constraint if exists requetes_etape_check;
alter table public.requetes add constraint requetes_etape_check check (etape in
  ('a_accepter', 'acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_envoye',
   'devis_accepte', 'devis_refuse', 'travaux', 'facturee'));

-- Le client voit ses demandes, leurs lignes de devis et leurs photos
drop policy if exists "client voit ses demandes" on public.requetes;
create policy "client voit ses demandes" on public.requetes for select using (client_user_id = auth.uid());
drop policy if exists "client voit ses devis" on public.devis_lignes;
create policy "client voit ses devis" on public.devis_lignes for select using (
  exists (select 1 from public.requetes r where r.id = requete_id and r.client_user_id = auth.uid()));
drop policy if exists "photos mission client" on storage.objects;
create policy "photos mission client" on storage.objects for select to authenticated using (
  bucket_id = 'requetes'
  and exists (select 1 from public.requetes r where r.client_user_id = auth.uid()
              and (name = any (r.photos) or name = any (r.diagnostic_photos))));

-- Rôle de l'utilisateur connecté dans une mission : 'client', 'prestataire', 'admin' ou null
create or replace function public.role_mission(p_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from requetes r join prestataires p on p.id = r.prestataire_id
                 where r.id = p_id and p.user_id = auth.uid()) then 'prestataire'
    when exists (select 1 from requetes r where r.id = p_id and r.client_user_id = auth.uid()) then 'client'
    when public.is_admin() then 'admin'
  end;
$$;
grant execute on function public.role_mission to authenticated;

-- ============ Création de la demande (remplace la version de 0004) ============
-- Le client doit être connecté (compte anonyme automatique). p_prestataire_id : demande directe
-- depuis la fiche d'un prestataire ; sinon l'équipe Yawilink choisit le prestataire.
drop function if exists public.creer_requete(text, text, text, text, double precision, double precision, integer, text, text[]);
create or replace function public.creer_requete(
  p_metier text,
  p_description text,
  p_telephone text,
  p_nom text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_precision integer default null,
  p_repere text default null,
  p_photos text[] default '{}',
  p_prestataire_id uuid default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_photo text;
begin
  if auth.uid() is null then raise exception 'Session expirée, rechargez la page'; end if;
  if not exists (select 1 from metiers where slug = p_metier and actif) then raise exception 'Métier indisponible'; end if;
  if p_telephone !~ '^\+?[0-9]{8,15}$' then raise exception 'Numéro invalide'; end if;
  if p_latitude is null and coalesce(char_length(trim(p_repere)), 0) < 3 then
    raise exception 'Indiquez votre position ou un repère';
  end if;
  if coalesce(array_length(p_photos, 1), 0) > 3 then raise exception '3 photos maximum'; end if;
  foreach v_photo in array coalesce(p_photos, '{}') loop
    if v_photo !~ '^[0-9a-f-]{36}/[1-3]\.jpg$' then raise exception 'Photo invalide'; end if;
  end loop;
  if p_prestataire_id is not null and not exists (
    select 1 from prestataires where id = p_prestataire_id and statut = 'valide' and not demo) then
    raise exception 'Prestataire indisponible';
  end if;
  if (select count(*) from requetes where (client_telephone = p_telephone or client_user_id = auth.uid())
      and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes, appelez-nous directement';
  end if;

  insert into requetes (metier_slug, description, client_telephone, client_nom, client_user_id,
                        latitude, longitude, precision_m, repere, photos)
  values (p_metier, trim(p_description), p_telephone, nullif(trim(p_nom), ''), auth.uid(),
          p_latitude, p_longitude, p_precision, nullif(trim(p_repere), ''), coalesce(p_photos, '{}'))
  returning id into v_id;

  -- demande directe : envoyée tout de suite au prestataire choisi (le déclencheur met l'étape « à accepter »)
  if p_prestataire_id is not null then
    update requetes set prestataire_id = p_prestataire_id, statut = 'assignee' where id = v_id;
  end if;
  return v_id;
end $$;
grant execute on function public.creer_requete to authenticated;

-- ============ Nouvelles actions du prestataire ============
create or replace function public.partir_mission(p_id uuid, p_lat double precision default null, p_lng double precision default null)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape not in ('acceptee', 'en_route') then raise exception 'Action impossible à cette étape'; end if;
  update requetes set etape = 'en_route', depart_le = coalesce(depart_le, now()),
    presta_lat = p_lat, presta_lng = p_lng, presta_pos_le = case when p_lat is null then null else now() end
  where id = p_id;
end $$;

create or replace function public.maj_position_mission(p_id uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  update requetes q set presta_lat = p_lat, presta_lng = p_lng, presta_pos_le = now()
  from prestataires p
  where q.id = p_id and p.id = q.prestataire_id and p.user_id = auth.uid() and q.etape = 'en_route';
end $$;

create or replace function public.arriver_mission(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape not in ('acceptee', 'en_route') then raise exception 'Action impossible à cette étape'; end if;
  update requetes set etape = 'arrive', arrivee_le = now(), presta_lat = null, presta_lng = null where id = p_id;
end $$;

create or replace function public.commencer_travaux(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape <> 'devis_accepte' then raise exception 'Le client doit d''abord accepter le devis'; end if;
  update requetes set etape = 'travaux', travaux_le = now() where id = p_id;
end $$;

-- Diagnostic : possible dès l'acceptation (sur place de préférence)
create or replace function public.enregistrer_diagnostic(p_id uuid, p_texte text, p_photos text[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare r requetes; v_photo text;
begin
  r := ma_mission(p_id);
  if r.etape not in ('acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_refuse') then
    raise exception 'Diagnostic non modifiable à cette étape';
  end if;
  if char_length(trim(coalesce(p_texte, ''))) < 3 then raise exception 'Décrivez la panne constatée'; end if;
  if coalesce(array_length(p_photos, 1), 0) > 3 then raise exception '3 photos maximum'; end if;
  foreach v_photo in array coalesce(p_photos, '{}') loop
    if v_photo !~ ('^' || p_id::text || '/diag-[0-9]+\.jpg$') then raise exception 'Photo invalide'; end if;
  end loop;
  update requetes set diagnostic = trim(p_texte), diagnostic_photos = coalesce(p_photos, '{}'), diagnostic_le = now(),
    etape = case when etape in ('acceptee', 'en_route', 'arrive') then 'diagnostic_fait' else etape end,
    presta_lat = null, presta_lng = null
  where id = p_id;
end $$;

-- Facture : une fois les travaux commencés (ou directement après l'accord du client)
create or replace function public.terminer_mission(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape not in ('devis_accepte', 'travaux') then raise exception 'Le client doit d''abord accepter le devis'; end if;
  update requetes set etape = 'facturee', statut = 'terminee', facture_le = now(),
    travaux_le = coalesce(travaux_le, now()),
    facture_numero = 'YL-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('facture_seq')::text, 5, '0')
  where id = p_id;
  update prestataires set nb_terminees = nb_terminees + 1 where id = r.prestataire_id;
  return r.client_token;
end $$;

grant execute on function public.partir_mission, public.maj_position_mission, public.arriver_mission,
  public.commencer_travaux to authenticated;

-- Le client répond au devis depuis son compte
create or replace function public.repondre_devis_client(p_id uuid, p_accepte boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update requetes set etape = case when p_accepte then 'devis_accepte' else 'devis_refuse' end,
    devis_repondu_le = now()
  where id = p_id and client_user_id = auth.uid() and etape = 'devis_envoye';
  if not found then raise exception 'Ce devis n''attend plus de réponse'; end if;
end $$;
grant execute on function public.repondre_devis_client to authenticated;

-- Le lien /mission/[jeton] reste utilisable (devis et facture), y compris aux nouvelles étapes
create or replace function public.lire_mission(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'metier', m.nom, 'icone', m.icone,
    'description', r.description, 'client_nom', r.client_nom, 'cree_le', r.created_at,
    'prestataire', p.nom, 'etape', r.etape, 'statut', r.statut,
    'diagnostic', r.diagnostic, 'diagnostic_le', r.diagnostic_le,
    'total', r.montant_total, 'devis_envoye_le', r.devis_envoye_le, 'devis_repondu_le', r.devis_repondu_le,
    'facture_numero', r.facture_numero, 'facture_le', r.facture_le,
    'lignes', coalesce((select jsonb_agg(jsonb_build_object('categorie', l.categorie, 'libelle', l.libelle,
               'quantite', l.quantite, 'prix_unitaire', l.prix_unitaire) order by l.position)
             from devis_lignes l where l.requete_id = r.id), '[]'::jsonb))
  from requetes r
  join metiers m on m.slug = r.metier_slug
  left join prestataires p on p.id = r.prestataire_id
  where r.client_token = p_token
    and r.etape in ('devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee');
$$;

-- ============ Historique des étapes ============
create table if not exists public.mission_evenements (
  id bigserial primary key,
  requete_id uuid not null references public.requetes(id) on delete cascade,
  etape text not null,
  created_at timestamptz not null default now()
);
create index if not exists mission_evenements_idx on public.mission_evenements (requete_id, id);
alter table public.mission_evenements enable row level security;
drop policy if exists "participants voient l'historique" on public.mission_evenements;
create policy "participants voient l'historique" on public.mission_evenements for select
  using (public.role_mission(requete_id) is not null);

-- ============ Notifications (dans l'application) ============
create table if not exists public.notifications (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  titre text not null,
  texte text,
  lien text,
  lu boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_idx on public.notifications (user_id, id desc);
alter table public.notifications enable row level security;
drop policy if exists "mes notifications" on public.notifications;
create policy "mes notifications" on public.notifications for select using (user_id = auth.uid());
drop policy if exists "je marque lu" on public.notifications;
create policy "je marque lu" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.notifier(p_user uuid, p_titre text, p_texte text, p_lien text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, titre, texte, lien)
  select p_user, p_titre, p_texte, p_lien where p_user is not null;
$$;
revoke execute on function public.notifier from public, anon, authenticated;

create or replace function public.notifier_admins(p_titre text, p_texte text, p_lien text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, titre, texte, lien) select user_id, p_titre, p_texte, p_lien from admins;
$$;
revoke execute on function public.notifier_admins from public, anon, authenticated;

-- Chaque changement d'étape : historique + notification au bon destinataire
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
        perform notifier(new.client_user_id, 'Prestataire trouvé', v_presta_nom || ' a accepté votre demande.', v_client);
      when 'en_route' then
        perform notifier(new.client_user_id, 'Le prestataire est en route', 'Suivez son arrivée sur la carte.', v_client);
      when 'arrive' then
        perform notifier(new.client_user_id, 'Le prestataire est arrivé', v_presta_nom || ' est sur place.', v_client);
      when 'diagnostic_fait' then
        perform notifier(new.client_user_id, 'Diagnostic fait', 'Le prestataire prépare votre devis.', v_client);
      when 'devis_envoye' then
        perform notifier(new.client_user_id, 'Votre devis est prêt', 'Montant : ' || to_char(new.montant_total, 'FM999G999G999G999') || ' GNF. Acceptez-le pour lancer les travaux.', v_client);
      when 'devis_accepte' then
        perform notifier(v_presta_user, 'Devis accepté', 'Le client a accepté votre devis. Vous pouvez commencer.', v_pro);
      when 'devis_refuse' then
        perform notifier(v_presta_user, 'Devis refusé', 'Le client a refusé le devis. Modifiez-le ou écrivez-lui.', v_pro);
        perform notifier_admins('Devis refusé · ' || v_metier, v_presta_nom, '/admin');
      when 'travaux' then
        perform notifier(new.client_user_id, 'Travaux commencés', v_presta_nom || ' a commencé les travaux.', v_client);
      when 'facturee' then
        perform notifier(new.client_user_id, 'Travaux terminés · votre facture', 'Facture ' || new.facture_numero || ' de ' || to_char(new.montant_total, 'FM999G999G999G999') || ' GNF.', v_client);
      else null;
    end case;
  end if;

  -- mission refusée par le prestataire : retour à l'équipe
  if old.prestataire_id is not null and new.prestataire_id is null and new.statut = 'en_traitement' then
    perform notifier_admins('Mission refusée · ' || v_metier, coalesce(right(new.note_admin, 140), ''), '/admin');
  end if;
  return new;
end $$;

drop trigger if exists trg_suivre_mission on public.requetes;
create trigger trg_suivre_mission after insert or update on public.requetes
for each row execute function public.suivre_mission();

-- Dossier prestataire validé ou refusé : notification dans son espace pro
create or replace function public.notifier_dossier()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.statut is distinct from old.statut then
    if new.statut = 'valide' then
      perform notifier(new.user_id, 'Profil validé', 'Vous êtes visible par les clients et pouvez recevoir des missions.', '/pro');
    elsif new.statut = 'refuse' then
      perform notifier(new.user_id, 'Dossier refusé', coalesce('Motif : ' || new.motif_refus, ''), '/pro');
    elsif new.statut = 'suspendu' then
      perform notifier(new.user_id, 'Profil suspendu', 'Contactez l''équipe Yawilink.', '/pro');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists trg_notifier_dossier on public.prestataires;
create trigger trg_notifier_dossier after update on public.prestataires
for each row execute function public.notifier_dossier();

-- ============ Messagerie de la mission ============
create table if not exists public.messages (
  id bigserial primary key,
  requete_id uuid not null references public.requetes(id) on delete cascade,
  auteur_id uuid references auth.users(id) on delete set null,
  auteur_role text not null check (auteur_role in ('client', 'prestataire', 'admin')),
  texte text not null check (char_length(texte) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_idx on public.messages (requete_id, id);
alter table public.messages enable row level security;
drop policy if exists "participants lisent" on public.messages;
create policy "participants lisent" on public.messages for select using (public.role_mission(requete_id) is not null);

create or replace function public.envoyer_message(p_id uuid, p_texte text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_role text; v_id bigint; r requetes; v_presta_user uuid; v_extrait text := left(trim(p_texte), 140);
begin
  v_role := role_mission(p_id);
  if v_role is null then raise exception 'Conversation introuvable'; end if;
  if char_length(trim(coalesce(p_texte, ''))) = 0 then raise exception 'Message vide'; end if;
  select * into r from requetes where id = p_id;
  if r.statut = 'annulee' then raise exception 'Demande annulée'; end if;
  if (select count(*) from messages where auteur_id = auth.uid() and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Trop de messages, patientez un instant';
  end if;
  insert into messages (requete_id, auteur_id, auteur_role, texte) values (p_id, auth.uid(), v_role, trim(p_texte))
  returning id into v_id;

  select user_id into v_presta_user from prestataires where id = r.prestataire_id;
  if v_role <> 'client' then perform notifier(r.client_user_id, 'Nouveau message', v_extrait, '/mes-demandes/' || p_id); end if;
  if v_role <> 'prestataire' then perform notifier(v_presta_user, 'Message du client', v_extrait, '/pro/mission/' || p_id); end if;
  if v_role = 'client' and r.prestataire_id is null then perform notifier_admins('Message d''un client', v_extrait, '/admin'); end if;
  return v_id;
end $$;
grant execute on function public.envoyer_message to authenticated;

-- ============ Temps réel ============
-- L'application reçoit en direct : étapes et position du prestataire, messages, notifications
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.requetes; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.mission_evenements; exception when duplicate_object then null; end;
  end if;
end $$;
