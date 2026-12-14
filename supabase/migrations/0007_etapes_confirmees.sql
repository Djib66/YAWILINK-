-- Yawilink — étapes confirmées et devis validé par Yawilink
-- À exécuter dans Supabase › SQL Editor après 0006_application.sql.
--
-- 1. Le prestataire appuie « J'ai bougé » puis « Je suis arrivé ».
-- 2. Le client confirme « Oui, il est arrivé » (ou « Pas encore » : l'équipe est prévenue).
-- 3. Le devis du prestataire part d'abord chez Yawilink (étape devis_a_valider) :
--    l'équipe ajoute les frais Yawilink, puis l'envoie au client.
--
-- Étapes : a_accepter → acceptee → en_route → arrive → diagnostic_fait → devis_a_valider → devis_envoye
--          → devis_accepte (ou devis_refuse) → travaux → facturee

alter table public.requetes
  add column if not exists arrivee_confirmee_le timestamptz,
  add column if not exists montant_prestataire bigint,          -- total des lignes du prestataire (GNF)
  add column if not exists frais_yawilink bigint not null default 0, -- frais ajoutés par l'équipe (GNF)
  add column if not exists devis_valide_le timestamptz;

alter table public.requetes drop constraint if exists requetes_etape_check;
alter table public.requetes add constraint requetes_etape_check check (etape in
  ('a_accepter', 'acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_a_valider', 'devis_envoye',
   'devis_accepte', 'devis_refuse', 'travaux', 'facturee'));

-- Devis déjà envoyés avant cette migration : le montant du prestataire est le total
update public.requetes set montant_prestataire = montant_total
where montant_prestataire is null and montant_total is not null;

-- ============ Arrivée : le prestataire signale, le client confirme ============
create or replace function public.arriver_mission(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape not in ('acceptee', 'en_route') then raise exception 'Action impossible à cette étape'; end if;
  update requetes set etape = 'arrive', arrivee_le = now(), arrivee_confirmee_le = null,
    presta_lat = null, presta_lng = null
  where id = p_id;
end $$;

-- p_oui = true : « Oui, il est arrivé » ; false : « Pas encore » (l'équipe et le prestataire sont prévenus)
-- Le client ou l'équipe Yawilink (après un appel au client) peut confirmer.
create or replace function public.confirmer_arrivee(p_id uuid, p_oui boolean default true)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes; v_role text; v_presta_user uuid; v_nom text;
begin
  v_role := role_mission(p_id);
  if coalesce(v_role, '') not in ('client', 'admin') then raise exception 'Action réservée au client'; end if;
  select * into r from requetes where id = p_id;
  if r.arrivee_le is null then raise exception 'Le prestataire n''a pas encore signalé son arrivée'; end if;
  if r.arrivee_confirmee_le is not null then return; end if; -- déjà confirmé
  select user_id, nom into v_presta_user, v_nom from prestataires where id = r.prestataire_id;

  if p_oui then
    update requetes set arrivee_confirmee_le = now() where id = p_id;
    insert into mission_evenements (requete_id, etape) values (p_id, 'arrivee_confirmee');
    perform notifier(v_presta_user, 'Arrivée confirmée',
      case when v_role = 'admin' then 'Yawilink confirme votre arrivée.' else 'Le client confirme que vous êtes arrivé.' end,
      '/pro/mission/' || p_id);
  else
    insert into mission_evenements (requete_id, etape) values (p_id, 'arrivee_contestee');
    perform notifier(v_presta_user, 'Le client ne vous voit pas', 'Le client dit que vous n''êtes pas encore arrivé. Appelez-le.', '/pro/mission/' || p_id);
    perform notifier_admins('Arrivée contestée', coalesce(v_nom, 'Le prestataire') || ' dit être arrivé, le client dit que non.', '/admin');
  end if;
end $$;
grant execute on function public.confirmer_arrivee to authenticated;

-- ============ Devis : prestataire → Yawilink (frais) → client ============
-- p_envoyer : le devis part chez Yawilink pour validation (et non plus directement au client)
create or replace function public.enregistrer_devis(p_id uuid, p_lignes jsonb, p_envoyer boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare r requetes; v_total bigint;
begin
  r := ma_mission(p_id);
  if r.etape not in ('diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_refuse') then
    raise exception 'Faites d''abord le diagnostic';
  end if;
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) = 0 then raise exception 'Ajoutez au moins une ligne'; end if;
  if jsonb_array_length(p_lignes) > 30 then raise exception '30 lignes maximum'; end if;

  delete from devis_lignes where requete_id = p_id;
  insert into devis_lignes (requete_id, position, categorie, libelle, quantite, prix_unitaire)
  select p_id, l.ord::smallint,
    coalesce(nullif(l.v->>'categorie', ''), 'autre'),
    trim(l.v->>'libelle'),
    coalesce((l.v->>'quantite')::numeric, 1),
    (l.v->>'prix_unitaire')::bigint
  from jsonb_array_elements(p_lignes) with ordinality as l(v, ord);

  select round(sum(quantite * prix_unitaire))::bigint into v_total from devis_lignes where requete_id = p_id;
  update requetes set montant_prestataire = v_total,
    montant_total = v_total + frais_yawilink,
    -- modifié après l'envoi : il repasse par Yawilink
    etape = case when p_envoyer or etape = 'devis_envoye' then 'devis_a_valider' else etape end,
    devis_envoye_le = case when p_envoyer then now() else devis_envoye_le end,
    devis_repondu_le = case when p_envoyer then null else devis_repondu_le end
  where id = p_id;
  return r.client_token;
end $$;

-- L'équipe Yawilink ajoute ses frais et envoie le devis au client
create or replace function public.valider_devis(p_id uuid, p_frais bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Réservé à l''équipe Yawilink'; end if;
  if p_frais is null or p_frais < 0 then raise exception 'Frais invalides'; end if;
  update requetes set frais_yawilink = p_frais,
    montant_total = coalesce(montant_prestataire, 0) + p_frais,
    etape = 'devis_envoye', devis_valide_le = now(), devis_envoye_le = now(), devis_repondu_le = null
  where id = p_id and etape = 'devis_a_valider';
  if not found then raise exception 'Ce devis n''attend pas de validation'; end if;
end $$;
grant execute on function public.valider_devis to authenticated;

-- L'équipe renvoie le devis au prestataire pour correction (message dans la messagerie de la mission)
create or replace function public.renvoyer_devis(p_id uuid, p_motif text)
returns void language plpgsql security definer set search_path = public as $$
declare v_presta_user uuid;
begin
  if not is_admin() then raise exception 'Réservé à l''équipe Yawilink'; end if;
  update requetes set etape = 'diagnostic_fait' where id = p_id and etape = 'devis_a_valider';
  if not found then raise exception 'Ce devis n''attend pas de validation'; end if;
  insert into messages (requete_id, auteur_id, auteur_role, texte)
  values (p_id, auth.uid(), 'admin', 'Devis à corriger : ' || coalesce(nullif(trim(p_motif), ''), 'voir avec l''équipe Yawilink'));
  select p.user_id into v_presta_user from requetes q join prestataires p on p.id = q.prestataire_id where q.id = p_id;
  perform notifier(v_presta_user, 'Devis à corriger', left(coalesce(p_motif, ''), 140), '/pro/mission/' || p_id);
end $$;
grant execute on function public.renvoyer_devis to authenticated;

-- Le lien /mission/[jeton] montre aussi les frais Yawilink
create or replace function public.lire_mission(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'metier', m.nom, 'icone', m.icone,
    'description', r.description, 'client_nom', r.client_nom, 'cree_le', r.created_at,
    'prestataire', p.nom, 'etape', r.etape, 'statut', r.statut,
    'diagnostic', r.diagnostic, 'diagnostic_le', r.diagnostic_le,
    'total', r.montant_total, 'frais', r.frais_yawilink,
    'devis_envoye_le', r.devis_envoye_le, 'devis_repondu_le', r.devis_repondu_le,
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

-- Le client ne voit les lignes du devis qu'une fois validé par Yawilink
drop policy if exists "client voit ses devis" on public.devis_lignes;
create policy "client voit ses devis" on public.devis_lignes for select using (
  exists (select 1 from public.requetes r where r.id = requete_id and r.client_user_id = auth.uid()
          and r.etape in ('devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee')));

-- ============ Notifications de chaque étape (remplace la version de 0006) ============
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
        perform notifier(new.client_user_id, 'Le prestataire a bougé', v_presta_nom || ' est en route. Suivez-le sur la carte.', v_client);
      when 'arrive' then
        perform notifier(new.client_user_id, 'Le prestataire dit être arrivé', 'Confirmez-vous qu''il est bien là ?', v_client);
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
