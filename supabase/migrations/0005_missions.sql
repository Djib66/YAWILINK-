-- Yawilink — missions des prestataires : acceptation, diagnostic, devis, facture
-- À exécuter dans Supabase › SQL Editor après 0004_parcours_client.sql.
--
-- Parcours d'une demande client (table requetes) une fois envoyée à un prestataire par l'admin :
--   a_accepter → acceptee → diagnostic_fait → devis_envoye → devis_accepte (ou devis_refuse) → facturee
-- Le client suit tout avec un lien unique /mission/[client_token], sans compte.

-- ============ Colonnes de la mission ============
alter table public.requetes
  add column if not exists etape text check (etape in
    ('a_accepter', 'acceptee', 'diagnostic_fait', 'devis_envoye', 'devis_accepte', 'devis_refuse', 'facturee')),
  add column if not exists client_token uuid unique not null default gen_random_uuid(),
  add column if not exists accepte_le timestamptz,
  add column if not exists diagnostic text check (char_length(diagnostic) <= 2000),
  add column if not exists diagnostic_photos text[] not null default '{}',
  add column if not exists diagnostic_le timestamptz,
  add column if not exists montant_total bigint,            -- en francs guinéens (GNF)
  add column if not exists devis_envoye_le timestamptz,
  add column if not exists devis_repondu_le timestamptz,
  add column if not exists facture_numero text unique,
  add column if not exists facture_le timestamptz;

create index if not exists requetes_prestataire_idx on public.requetes (prestataire_id, created_at desc);

-- Lignes du devis (et de la facture, qui reprend le devis accepté)
create table if not exists public.devis_lignes (
  id uuid primary key default gen_random_uuid(),
  requete_id uuid not null references public.requetes(id) on delete cascade,
  position smallint not null,
  categorie text not null default 'autre' check (categorie in ('main_oeuvre', 'piece', 'deplacement', 'autre')),
  libelle text not null check (char_length(libelle) between 1 and 200),
  quantite numeric(10, 2) not null default 1 check (quantite > 0),
  prix_unitaire bigint not null check (prix_unitaire >= 0)   -- GNF
);
create index if not exists devis_lignes_requete_idx on public.devis_lignes (requete_id, position);

create sequence if not exists public.facture_seq;

-- Quand l'admin envoie (ou retire) la mission à un prestataire, l'étape repart de zéro
create or replace function public.mission_assignee()
returns trigger language plpgsql as $$
begin
  if new.prestataire_id is distinct from old.prestataire_id then
    new.etape := case when new.prestataire_id is null then null else 'a_accepter' end;
    new.accepte_le := null;
  end if;
  return new;
end $$;

drop trigger if exists trg_mission_assignee on public.requetes;
create trigger trg_mission_assignee before update on public.requetes
for each row execute function public.mission_assignee();

-- ============ Sécurité ============
-- Le prestataire voit les missions qui lui sont envoyées (les modifications passent par les fonctions ci-dessous)
drop policy if exists "presta voit ses missions" on public.requetes;
create policy "presta voit ses missions" on public.requetes for select using (
  exists (select 1 from public.prestataires p where p.id = prestataire_id and p.user_id = auth.uid()));

alter table public.devis_lignes enable row level security;
drop policy if exists "admin devis" on public.devis_lignes;
create policy "admin devis" on public.devis_lignes for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "presta voit ses devis" on public.devis_lignes;
create policy "presta voit ses devis" on public.devis_lignes for select using (
  exists (select 1 from public.requetes r join public.prestataires p on p.id = r.prestataire_id
          where r.id = requete_id and p.user_id = auth.uid()));

-- Mission du prestataire connecté, verrouillée pour modification (sinon erreur)
create or replace function public.ma_mission(p_id uuid)
returns public.requetes language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  select q.* into r from requetes q join prestataires p on p.id = q.prestataire_id
  where q.id = p_id and p.user_id = auth.uid() and q.statut not in ('annulee', 'terminee')
  for update of q;
  if not found then raise exception 'Mission introuvable'; end if;
  return r;
end $$;
revoke execute on function public.ma_mission from public, anon, authenticated;

-- ============ Actions du prestataire ============
create or replace function public.accepter_mission(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape <> 'a_accepter' then raise exception 'Mission déjà acceptée'; end if;
  update requetes set etape = 'acceptee', accepte_le = now() where id = p_id;
end $$;

create or replace function public.refuser_mission(p_id uuid, p_motif text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r requetes; v_nom text;
begin
  r := ma_mission(p_id);
  if r.etape not in ('a_accepter', 'acceptee') then raise exception 'Impossible : le diagnostic est déjà fait'; end if;
  select nom into v_nom from prestataires where id = r.prestataire_id;
  -- la mission revient à l'équipe Yawilink (le déclencheur remet l'étape à zéro)
  update requetes set prestataire_id = null, statut = 'en_traitement',
    note_admin = concat_ws(E'\n', note_admin, format('Refusée par %s : %s', v_nom, coalesce(nullif(trim(p_motif), ''), 'sans motif')))
  where id = p_id;
end $$;

create or replace function public.enregistrer_diagnostic(p_id uuid, p_texte text, p_photos text[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
declare r requetes; v_photo text;
begin
  r := ma_mission(p_id);
  if r.etape not in ('acceptee', 'diagnostic_fait', 'devis_refuse') then raise exception 'Diagnostic non modifiable à cette étape'; end if;
  if char_length(trim(coalesce(p_texte, ''))) < 3 then raise exception 'Décrivez la panne constatée'; end if;
  if coalesce(array_length(p_photos, 1), 0) > 3 then raise exception '3 photos maximum'; end if;
  foreach v_photo in array coalesce(p_photos, '{}') loop
    if v_photo !~ ('^' || p_id::text || '/diag-[0-9]+\.jpg$') then raise exception 'Photo invalide'; end if;
  end loop;
  update requetes set diagnostic = trim(p_texte), diagnostic_photos = coalesce(p_photos, '{}'), diagnostic_le = now(),
    etape = case when etape = 'acceptee' then 'diagnostic_fait' else etape end
  where id = p_id;
end $$;

-- Enregistre les lignes du devis ; si p_envoyer, le devis part au client (renvoie le jeton du lien client)
-- p_lignes : [{ "categorie": "piece", "libelle": "Thermostat", "quantite": 1, "prix_unitaire": 150000 }, ...]
create or replace function public.enregistrer_devis(p_id uuid, p_lignes jsonb, p_envoyer boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare r requetes; v_total bigint;
begin
  r := ma_mission(p_id);
  if r.etape not in ('diagnostic_fait', 'devis_envoye', 'devis_refuse') then raise exception 'Faites d''abord le diagnostic'; end if;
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
  update requetes set montant_total = v_total,
    etape = case when p_envoyer then 'devis_envoye' else etape end,
    devis_envoye_le = case when p_envoyer then now() else devis_envoye_le end,
    devis_repondu_le = case when p_envoyer then null else devis_repondu_le end
  where id = p_id;
  return r.client_token;
end $$;

-- Travaux terminés : la facture est générée à partir du devis accepté
create or replace function public.terminer_mission(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare r requetes;
begin
  r := ma_mission(p_id);
  if r.etape <> 'devis_accepte' then raise exception 'Le client doit d''abord accepter le devis'; end if;
  update requetes set etape = 'facturee', statut = 'terminee', facture_le = now(),
    facture_numero = 'YL-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('facture_seq')::text, 5, '0')
  where id = p_id;
  update prestataires set nb_terminees = nb_terminees + 1 where id = r.prestataire_id;
  return r.client_token;
end $$;

grant execute on function public.accepter_mission, public.refuser_mission, public.enregistrer_diagnostic,
  public.enregistrer_devis, public.terminer_mission to authenticated;

-- ============ Côté client (sans compte, avec son lien) ============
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
    and r.etape in ('devis_envoye', 'devis_accepte', 'devis_refuse', 'facturee');
$$;

create or replace function public.repondre_devis(p_token uuid, p_accepte boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update requetes set etape = case when p_accepte then 'devis_accepte' else 'devis_refuse' end,
    devis_repondu_le = now()
  where client_token = p_token and etape = 'devis_envoye';
  if not found then raise exception 'Ce devis n''attend plus de réponse'; end if;
end $$;

grant execute on function public.lire_mission, public.repondre_devis to anon, authenticated;

-- ============ Photos du diagnostic ============
-- Le prestataire dépose ses photos dans le dossier de la mission : <id mission>/diag-<horodatage>.jpg
drop policy if exists "diagnostic envoi" on storage.objects;
create policy "diagnostic envoi" on storage.objects for insert to authenticated with check (
  bucket_id = 'requetes' and name ~ '^[0-9a-f-]{36}/diag-[0-9]+\.jpg$'
  and exists (select 1 from public.requetes r join public.prestataires p on p.id = r.prestataire_id
              where r.id::text = (storage.foldername(name))[1] and p.user_id = auth.uid()));

-- Le prestataire voit les photos du client et celles de son diagnostic
drop policy if exists "photos mission presta" on storage.objects;
create policy "photos mission presta" on storage.objects for select to authenticated using (
  bucket_id = 'requetes'
  and exists (select 1 from public.requetes r join public.prestataires p on p.id = r.prestataire_id
              where p.user_id = auth.uid()
                and (name = any (r.photos) or r.id::text = (storage.foldername(name))[1])));

-- ============ Correctif : notes et compteurs des prestataires ============
-- Le garde-fou de 0001 remettait à zéro note_moyenne, nb_avis et nb_terminees même quand
-- c'était une fonction de confiance (laisser_avis, terminer_demande, terminer_mission) qui les modifiait :
-- les notes des clients n'étaient donc jamais enregistrées.
-- Désormais il ne bloque que les modifications faites directement par un utilisateur (rôles anon / authenticated).
create or replace function public.proteger_champs_prestataire()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    new.statut := old.statut;
    new.motif_refus := old.motif_refus;
    new.valide_le := old.valide_le;
    new.note_moyenne := old.note_moyenne;
    new.nb_avis := old.nb_avis;
    new.nb_terminees := old.nb_terminees;
  end if;
  return new;
end $$;
