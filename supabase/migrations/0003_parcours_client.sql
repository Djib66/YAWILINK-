-- Yawilink — parcours client v2
-- Le client choisit un métier puis, soit il appelle le centre Yawilink (24h/24),
-- soit il envoie une demande écrite (description, photos, position GPS).
-- Les demandes arrivent chez l'équipe Yawilink (admin), qui trouve le prestataire le plus proche.
-- À exécuter dans Supabase › SQL Editor après 0001_init.sql et 0002_geolocalisation.sql.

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
