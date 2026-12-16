-- ================================================================
-- YAWILINK : mise à jour de la base en ligne (migrations 0003 à 0009)
-- Supabase › SQL Editor › New query : tout coller, puis « Run ».
-- À exécuter UNE SEULE FOIS. Les migrations 0001 et 0002 sont déjà en ligne.
-- Testé sans erreur le 16/12/2026 sur PostgreSQL.
-- ================================================================

-- ################ 0003_profils_exemples.sql ################
-- Yawilink — profils prestataires d'exemple
-- Pour que la plateforme ne paraisse pas vide au lancement et pour les démonstrations.
-- Ils sont marqués « Profil exemple » partout et ne peuvent pas recevoir de demandes.
-- Pour tous les supprimer : delete from public.prestataires where demo;

alter table public.prestataires
  add column if not exists demo boolean not null default false;

-- Un profil exemple n'a pas de compte utilisateur
alter table public.prestataires alter column user_id drop not null;
alter table public.prestataires drop constraint if exists prestataires_compte_ou_demo;
alter table public.prestataires add constraint prestataires_compte_ou_demo check (demo or user_id is not null);

-- Pas de demande vers un profil exemple
create or replace function public.bloquer_demande_demo()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.prestataires where id = new.prestataire_id and demo) then
    raise exception 'Ce profil est un exemple : il ne reçoit pas de demandes.';
  end if;
  return new;
end $$;

drop trigger if exists trg_bloquer_demande_demo on public.demandes;
create trigger trg_bloquer_demande_demo before insert on public.demandes
for each row execute function public.bloquer_demande_demo();

-- La liste renvoie aussi l'indicateur demo
drop function if exists public.prestataires_proches(text, double precision, double precision, smallint);
create or replace function public.prestataires_proches(
  p_metier text, p_lat double precision, p_lng double precision, p_commune smallint default null
) returns table (
  id uuid, nom text, photo_url text, note_moyenne numeric, nb_avis integer,
  latitude double precision, longitude double precision, adresse text,
  distance_km double precision, communes text, demo boolean
) language sql stable as $$
  select p.id, p.nom, p.photo_url, p.note_moyenne, p.nb_avis, p.latitude, p.longitude, p.adresse,
    case when p.latitude is null then null
         else round(public.distance_km(p_lat, p_lng, p.latitude, p.longitude)::numeric, 1)::double precision end,
    (select string_agg(c.nom, ', ' order by c.nom) from prestataire_communes pc join communes c on c.id = pc.commune_id where pc.prestataire_id = p.id),
    p.demo
  from prestataires p
  join metiers m on m.id = p.metier_id
  where p.statut = 'valide' and m.slug = p_metier
    and (p_commune is null or exists (select 1 from prestataire_communes pc where pc.prestataire_id = p.id and pc.commune_id = p_commune))
  order by p.demo asc, 9 asc nulls last, p.note_moyenne desc nulls last;
$$;
grant execute on function public.prestataires_proches to anon, authenticated;

-- ============ Les profils exemples ============
-- Pas de note ni d'avis inventés : ils apparaissent comme « Nouveau ».
with ins as (
  insert into public.prestataires (nom, whatsapp, metier_id, statut, demo, latitude, longitude, adresse, valide_le)
  select v.nom, '+224000000000', m.id, 'valide', true, v.lat, v.lng, v.adresse, now()
  from (values
    ('Garage exemple Kipé',        'mecanique',     9.6062, -13.6418, 'Kipé, près du carrefour'),
    ('Garage exemple Madina',      'mecanique',     9.5530, -13.6620, 'Madina, côté marché'),
    ('Garage exemple Enta',        'mecanique',     9.5850, -13.6050, 'Enta, près du marché'),
    ('Électricien exemple Dixinn', 'electricite',   9.5455, -13.6770, 'Dixinn centre'),
    ('Électricien exemple Lambanyi','electricite',  9.6560, -13.6010, 'Lambanyi'),
    ('Plombier exemple Kaloum',    'plomberie',     9.5110, -13.7100, 'Kaloum, quartier Almamya'),
    ('Plombier exemple Cosa',      'plomberie',     9.6300, -13.6200, 'Cosa'),
    ('Froid & Clim exemple Matoto','climatisation', 9.5720, -13.6150, 'Matoto, près de l''axe'),
    ('Froid & Clim exemple Ratoma','climatisation', 9.6180, -13.6480, 'Ratoma centre')
  ) as v(nom, metier, lat, lng, adresse)
  join public.metiers m on m.slug = v.metier
  where not exists (select 1 from public.prestataires p where p.nom = v.nom and p.demo)
  returning id, nom
)
insert into public.prestataire_communes (prestataire_id, commune_id)
select ins.id, c.id
from ins
join public.communes c on c.nom = case
  when ins.nom like '%Kipé%' or ins.nom like '%Lambanyi%' or ins.nom like '%Cosa%' or ins.nom like '%Ratoma%' then 'Ratoma'
  when ins.nom like '%Madina%' then 'Matam'
  when ins.nom like '%Matoto%' or ins.nom like '%Enta%' then 'Matoto'
  when ins.nom like '%Dixinn%' then 'Dixinn'
  else 'Kaloum' end;

-- ################ 0004_parcours_client.sql ################
-- Yawilink — parcours client v2
-- Le client choisit un métier puis, soit il appelle le centre Yawilink (24h/24),
-- soit il envoie une demande écrite (description, photos, position GPS).
-- Les demandes arrivent chez l'équipe Yawilink (admin), qui trouve le prestataire le plus proche.
-- À exécuter dans Supabase › SQL Editor après 0001, 0002 et 0003.

-- ============ Métiers : icône, catégorie, ordre d'affichage ============
alter table public.metiers
  add column if not exists icone text,
  add column if not exists categorie text,
  add column if not exists ordre smallint not null default 100;

insert into public.metiers (slug, nom, icone, categorie, ordre) values
  ('mecanique', 'Mécanicien', '🔧', 'auto', 10),
  ('vulcanisation', 'Vulcanisateur', '🛞', 'auto', 20),
  ('remorquage', 'Dépanneuse', '🚛', 'auto', 30),
  ('electricite-auto', 'Électricien auto', '🔋', 'auto', 40),
  ('electricite', 'Électricien', '⚡', 'maison', 50),
  ('plomberie', 'Plombier', '🚰', 'maison', 60),
  ('soudure', 'Soudeur', '🔥', 'maison', 70),
  ('maconnerie', 'Maçon', '🧱', 'maison', 80),
  ('menuiserie', 'Menuisier', '🪚', 'maison', 90),
  ('peinture', 'Peintre', '🎨', 'maison', 100),
  ('carrelage', 'Carreleur', '🔲', 'maison', 110),
  ('vitrerie', 'Vitrier / Alu', '🪟', 'maison', 120),
  ('serrurerie', 'Serrurier', '🔑', 'maison', 130),
  ('climatisation', 'Frigoriste / Clim', '❄️', 'appareils', 140),
  ('groupe-electrogene', 'Groupe électrogène', '🔌', 'appareils', 150),
  ('electromenager', 'Électroménager / TV', '📺', 'appareils', 160),
  ('telephone', 'Réparateur téléphone', '📱', 'appareils', 170),
  ('informatique', 'Informatique', '💻', 'appareils', 180),
  ('solaire', 'Panneaux solaires', '☀️', 'appareils', 190),
  ('coiffure', 'Coiffeur', '💈', 'personne', 200),
  ('tresses', 'Coiffeuse / Tresses', '💇🏾‍♀️', 'personne', 210),
  ('couture', 'Tailleur / Couturière', '🧵', 'personne', 220),
  ('esthetique', 'Maquillage / Ongles', '💅🏾', 'personne', 230),
  ('menage', 'Ménage', '🧹', 'services', 240),
  ('demenagement', 'Déménagement', '📦', 'services', 250),
  ('vidange-fosse', 'Vidange de fosse', '🚽', 'services', 260),
  ('livraison', 'Coursier / Livraison', '🛵', 'services', 270)

on conflict (slug) do update set
  nom = excluded.nom, icone = excluded.icone, categorie = excluded.categorie, ordre = excluded.ordre;

-- ============ Requêtes clients (reçues par l'équipe Yawilink) ============
create type public.statut_requete as enum ('nouvelle', 'en_traitement', 'assignee', 'terminee', 'annulee');

create table public.requetes (
  id uuid primary key default gen_random_uuid(),
  metier_slug text not null references public.metiers(slug),
  description text not null check (char_length(description) between 3 and 2000),
  client_telephone text not null,
  client_nom text check (char_length(client_nom) <= 80),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  precision_m integer,
  repere text check (char_length(repere) <= 300),
  photos text[] not null default '{}',       -- chemins dans le bucket privé "requetes"
  statut public.statut_requete not null default 'nouvelle',
  prestataire_id uuid references public.prestataires(id) on delete set null,
  note_admin text,
  created_at timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index on public.requetes (statut, created_at desc);

create or replace function public.maj_requete()
returns trigger language plpgsql as $$
begin new.maj_le := now(); return new; end $$;
create trigger trg_maj_requete before update on public.requetes
for each row execute function public.maj_requete();

-- Le client (sans compte) envoie sa demande
create or replace function public.creer_requete(
  p_metier text,
  p_description text,
  p_telephone text,
  p_nom text default null,
  p_latitude double precision default null,
  p_longitude double precision default null,
  p_precision integer default null,
  p_repere text default null,
  p_photos text[] default '{}'
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_photo text;
begin
  if not exists (select 1 from metiers where slug = p_metier and actif) then
    raise exception 'Métier indisponible';
  end if;
  if p_telephone !~ '^\+?[0-9]{8,15}$' then
    raise exception 'Numéro invalide';
  end if;
  if p_latitude is null and coalesce(char_length(trim(p_repere)), 0) < 3 then
    raise exception 'Indiquez votre position ou un repère';
  end if;
  if coalesce(array_length(p_photos, 1), 0) > 3 then
    raise exception '3 photos maximum';
  end if;
  foreach v_photo in array coalesce(p_photos, '{}') loop
    if v_photo !~ '^[0-9a-f-]{36}/[1-3]\.jpg$' then
      raise exception 'Photo invalide';
    end if;
  end loop;
  -- anti-spam : 5 demandes par numéro et par heure
  if (select count(*) from requetes where client_telephone = p_telephone
      and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes, appelez-nous directement';
  end if;

  insert into requetes (metier_slug, description, client_telephone, client_nom,
                        latitude, longitude, precision_m, repere, photos)
  values (p_metier, trim(p_description), p_telephone, nullif(trim(p_nom), ''),
          p_latitude, p_longitude, p_precision, nullif(trim(p_repere), ''), coalesce(p_photos, '{}'))
  returning id into v_id;
  return v_id;
end $$;

grant execute on function public.creer_requete to anon, authenticated;

-- Sécurité : seuls les admins lisent et traitent les requêtes
alter table public.requetes enable row level security;
create policy "admin requetes" on public.requetes for all
  using (public.is_admin()) with check (public.is_admin());

-- ============ Photos des requêtes ============
-- Bucket privé : le client peut déposer (images, 5 Mo max), seul l'admin peut lire.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('requetes', 'requetes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "requetes envoi" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'requetes' and name ~ '^[0-9a-f-]{36}/[1-3]\.jpg$');
create policy "requetes lecture admin" on storage.objects for select
  using (bucket_id = 'requetes' and public.is_admin());

-- ################ 0005_missions.sql ################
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

-- ################ 0006_application.sql ################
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

-- ################ 0007_etapes_confirmees.sql ################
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

-- ################ 0008_nouveaux_metiers.sql ################
-- Yawilink — 0008 : nouveaux métiers « Cuisinier / Traiteur » et « Photographe / Vidéaste »
-- À exécuter dans Supabase (SQL Editor), après 0007. Peut être relancé sans risque.

insert into public.metiers (slug, nom, icone, categorie, ordre) values
  ('cuisine', 'Cuisinier / Traiteur', '🍲', 'services', 245),
  ('photographe', 'Photographe / Vidéaste', '📷', 'services', 248)
on conflict (slug) do update
  set nom = excluded.nom, icone = excluded.icone, categorie = excluded.categorie, ordre = excluded.ordre;

-- ################ 0009_marketplace.sql ################
-- 0009 : marketplace de services
--   1. Profil prestataire complet : présentation, particulier ou entreprise (B2C / B2B), expérience, horaires
--   2. Ses services, avec un prix indicatif
--   3. Ses réalisations (photos avant / après, titre, description)
--   4. Présence en ligne (« en ligne », « vu il y a 10 min »)
--   5. Niveaux de vérification attribués par l'équipe Yawilink
--   6. Avis et réclamations reliés aux missions (requetes), et plus seulement à l'ancienne table demandes
-- S'exécute une seule fois, après 0008.

-- ============ 1. Profil ============
alter table public.prestataires
  add column if not exists bio text check (char_length(bio) <= 1200),
  add column if not exists type_compte text not null default 'particulier' check (type_compte in ('particulier', 'entreprise')),
  add column if not exists entreprise_nom text check (char_length(entreprise_nom) <= 120),
  add column if not exists rccm text check (char_length(rccm) <= 60),
  add column if not exists nif text check (char_length(nif) <= 60),
  add column if not exists annees_experience smallint check (annees_experience between 0 and 70),
  add column if not exists horaires text check (char_length(horaires) <= 120),
  add column if not exists intervient_urgence boolean not null default false,
  add column if not exists disponible boolean not null default true,      -- le prestataire peut se mettre « indisponible »
  add column if not exists derniere_activite timestamptz,                 -- présence en ligne
  -- Vérifications : seule l'équipe Yawilink peut les changer
  add column if not exists verif_identite boolean not null default false,
  add column if not exists verif_entreprise boolean not null default false,
  add column if not exists verif_competences boolean not null default false;

-- Un prestataire déjà validé a forcément eu sa pièce d'identité contrôlée
update public.prestataires set verif_identite = true where statut = 'valide' and not demo;

-- Le prestataire ne peut toujours pas changer son statut, ses compteurs ni ses vérifications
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
    new.verif_identite := old.verif_identite;
    new.verif_entreprise := old.verif_entreprise;
    new.verif_competences := old.verif_competences;
    -- Changer de nom d'entreprise, de RCCM ou de NIF retire la vérification entreprise
    if new.rccm is distinct from old.rccm or new.nif is distinct from old.nif or new.entreprise_nom is distinct from old.entreprise_nom then
      new.verif_entreprise := false;
    end if;
  end if;
  return new;
end $$;

-- ============ 2. Services ============
create table if not exists public.services_prestataire (
  id uuid primary key default gen_random_uuid(),
  prestataire_id uuid not null references public.prestataires(id) on delete cascade,
  titre text not null check (char_length(titre) between 2 and 80),
  description text check (char_length(description) <= 500),
  prix bigint check (prix >= 0),                  -- GNF ; vide = « sur devis »
  unite text not null default 'a_partir' check (unite in ('a_partir', 'forfait', 'heure', 'jour', 'm2', 'devis')),
  duree text check (char_length(duree) <= 40),     -- ex. « 1 à 2 heures »
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists services_prestataire_idx on public.services_prestataire (prestataire_id, position);
alter table public.services_prestataire enable row level security;

drop policy if exists "lecture services" on public.services_prestataire;
create policy "lecture services" on public.services_prestataire for select using (
  exists (select 1 from prestataires p where p.id = prestataire_id
          and (p.statut = 'valide' or p.user_id = auth.uid() or public.is_admin())));
drop policy if exists "gere ses services" on public.services_prestataire;
create policy "gere ses services" on public.services_prestataire for all using (
  public.is_admin() or exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()));

-- ============ 3. Réalisations ============
-- La table photos_travaux devient le portfolio : une réalisation = une photo (après),
-- éventuellement une photo avant, un titre et une description.
alter table public.photos_travaux
  add column if not exists titre text check (char_length(titre) <= 80),
  add column if not exists description text check (char_length(description) <= 500),
  add column if not exists avant_url text,
  add column if not exists position smallint not null default 0;

-- L'admin peut aussi retirer une photo inappropriée
drop policy if exists "admin gere photos" on public.photos_travaux;
create policy "admin gere photos" on public.photos_travaux for delete using (public.is_admin());

-- ============ 4. Présence en ligne ============
-- Appelée par l'application du prestataire toutes les 60 secondes tant qu'elle est ouverte
create or replace function public.signaler_presence()
returns void language sql security definer set search_path = public as $$
  update prestataires set derniere_activite = now() where user_id = auth.uid();
$$;
revoke execute on function public.signaler_presence from public, anon;
grant execute on function public.signaler_presence to authenticated;

-- ============ 5. Marketplace : liste publique ============
-- Tous les prestataires validés d'un métier (ou de tous), avec services, distance et présence
create or replace function public.marketplace(
  p_metier text default null, p_lat double precision default null, p_lng double precision default null,
  p_commune smallint default null, p_recherche text default null
) returns table (
  id uuid, nom text, photo_url text, metier text, metier_slug text, bio text, type_compte text, entreprise_nom text,
  note_moyenne numeric, nb_avis integer, nb_terminees integer, annees_experience smallint, adresse text, communes text,
  distance_km double precision, en_ligne boolean, derniere_activite timestamptz, disponible boolean, intervient_urgence boolean,
  verif_identite boolean, verif_entreprise boolean, verif_competences boolean, demo boolean,
  prix_min bigint, nb_services integer, nb_realisations integer, apercu text[]
) language sql stable security definer set search_path = public as $$
  select p.id, p.nom, p.photo_url, m.nom, m.slug, p.bio, p.type_compte, p.entreprise_nom,
    p.note_moyenne, p.nb_avis, p.nb_terminees, p.annees_experience, p.adresse,
    (select string_agg(c.nom, ', ' order by c.nom) from prestataire_communes pc join communes c on c.id = pc.commune_id where pc.prestataire_id = p.id),
    case when p_lat is not null and p.latitude is not null then public.distance_km(p_lat, p_lng, p.latitude, p.longitude) end,
    coalesce(p.derniere_activite > now() - interval '5 minutes', false), p.derniere_activite, p.disponible, p.intervient_urgence,
    p.verif_identite, p.verif_entreprise, p.verif_competences, p.demo,
    (select min(s.prix) from services_prestataire s where s.prestataire_id = p.id and s.prix > 0),
    (select count(*)::int from services_prestataire s where s.prestataire_id = p.id),
    (select count(*)::int from photos_travaux t where t.prestataire_id = p.id),
    (select array_agg(u) from (select t.url as u from photos_travaux t where t.prestataire_id = p.id order by t.position, t.created_at limit 3) x)
  from prestataires p join metiers m on m.id = p.metier_id
  where p.statut = 'valide'
    and (p_metier is null or m.slug = p_metier)
    and (p_commune is null or exists (select 1 from prestataire_communes pc where pc.prestataire_id = p.id and pc.commune_id = p_commune))
    and (p_recherche is null or p.nom ilike '%' || p_recherche || '%' or m.nom ilike '%' || p_recherche || '%'
         or exists (select 1 from services_prestataire s where s.prestataire_id = p.id and s.titre ilike '%' || p_recherche || '%'))
  order by p.demo, (p.disponible and p.derniere_activite > now() - interval '5 minutes') desc,
    case when p_lat is not null and p.latitude is not null then public.distance_km(p_lat, p_lng, p.latitude, p.longitude) end asc nulls last,
    p.note_moyenne desc nulls last, p.nb_terminees desc
  limit 200;
$$;
grant execute on function public.marketplace to anon, authenticated;

-- ============ 6. Avis et réclamations reliés aux missions ============
alter table public.avis alter column demande_id drop not null;
alter table public.avis add column if not exists requete_id uuid unique references public.requetes(id) on delete cascade;
alter table public.plaintes alter column demande_id drop not null;
alter table public.plaintes add column if not exists requete_id uuid references public.requetes(id) on delete cascade;

-- Le client note le prestataire depuis sa mission terminée (une seule fois)
create or replace function public.noter_mission(p_id uuid, p_note smallint, p_commentaire text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select * into r from requetes where id = p_id and client_user_id = auth.uid();
  if r.id is null then raise exception 'Demande introuvable'; end if;
  if r.etape is distinct from 'facturee' then raise exception 'Vous pourrez noter le prestataire une fois les travaux terminés.'; end if;
  if p_note not between 1 and 5 then raise exception 'Note invalide'; end if;
  if exists (select 1 from avis where requete_id = p_id) then raise exception 'Vous avez déjà donné votre avis.'; end if;
  insert into avis (requete_id, prestataire_id, note, commentaire)
  values (p_id, r.prestataire_id, p_note, nullif(trim(p_commentaire), ''));
  update prestataires set
    nb_avis = (select count(*) from avis where prestataire_id = r.prestataire_id),
    note_moyenne = (select round(avg(note)::numeric, 1) from avis where prestataire_id = r.prestataire_id)
  where id = r.prestataire_id;
  perform notifier((select user_id from prestataires where id = r.prestataire_id),
    'Nouvel avis : ' || p_note || '/5', left(coalesce(p_commentaire, ''), 120), '/pro/profil');
end $$;
grant execute on function public.noter_mission to authenticated;

-- Le client signale un problème sur sa mission (à tout moment)
create or replace function public.reclamer_mission(p_id uuid, p_message text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from requetes where id = p_id and client_user_id = auth.uid()) then
    raise exception 'Demande introuvable';
  end if;
  if char_length(trim(coalesce(p_message, ''))) < 3 then raise exception 'Décrivez le problème en quelques mots.'; end if;
  insert into plaintes (requete_id, message) values (p_id, trim(p_message));
  perform notifier_admins('Réclamation d''un client', left(trim(p_message), 120), '/admin');
end $$;
grant execute on function public.reclamer_mission to authenticated;

-- Le client voit son avis et ses réclamations
drop policy if exists "client voit ses plaintes" on public.plaintes;
create policy "client voit ses plaintes" on public.plaintes for select using (
  exists (select 1 from requetes r where r.id = requete_id and r.client_user_id = auth.uid()));

-- Temps réel pour la présence et les nouvelles tables
do $$ begin
  begin alter publication supabase_realtime add table public.services_prestataire; exception when others then null; end;
  begin alter publication supabase_realtime add table public.plaintes; exception when others then null; end;
end $$;
