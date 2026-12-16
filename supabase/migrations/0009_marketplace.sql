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
