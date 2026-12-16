-- 0010 : comptes pour tout le monde, badge bleu de certification
-- À exécuter une fois, après 0009. Ne supprime aucune donnée.

-- ============ 1. Profil de chaque membre (client ou prestataire) ============
create table if not exists public.profils (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nom text not null check (char_length(nom) between 1 and 80),
  telephone text check (char_length(telephone) <= 20),
  type_compte text not null default 'client' check (type_compte in ('client', 'prestataire')),
  certifie boolean not null default false,       -- badge bleu, donné par l'équipe Yawilink
  created_at timestamptz not null default now()
);
alter table public.profils enable row level security;

drop policy if exists "voit son profil" on public.profils;
create policy "voit son profil" on public.profils for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "cree son profil" on public.profils;
create policy "cree son profil" on public.profils for insert with check (user_id = auth.uid() and certifie = false);
drop policy if exists "modifie son profil" on public.profils;
create policy "modifie son profil" on public.profils for update using (user_id = auth.uid() or public.is_admin());

-- Seule l'équipe donne ou retire le badge bleu
create or replace function public.proteger_profil()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    new.certifie := old.certifie;
  end if;
  return new;
end $$;
drop trigger if exists trg_proteger_profil on public.profils;
create trigger trg_proteger_profil before update on public.profils
for each row execute function public.proteger_profil();

-- ============ 2. Badge bleu des prestataires ============
alter table public.prestataires add column if not exists certifie boolean not null default false;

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
    new.certifie := old.certifie;
    if new.rccm is distinct from old.rccm or new.nif is distinct from old.nif or new.entreprise_nom is distinct from old.entreprise_nom then
      new.verif_entreprise := false;
    end if;
  end if;
  return new;
end $$;

-- ============ 3. Garder ses demandes en créant son compte ============
-- Un client qui avait fait des demandes sans compte les retrouve dans son nouveau compte.
create table if not exists public.transferts (
  secret uuid primary key default gen_random_uuid(),
  ancien_uid uuid not null,
  created_at timestamptz not null default now()
);
alter table public.transferts enable row level security; -- aucun accès direct

create or replace function public.preparer_transfert()
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if auth.uid() is null then return null; end if;
  delete from transferts where created_at < now() - interval '1 day';
  insert into transferts (ancien_uid) values (auth.uid()) returning secret into v;
  return v;
end $$;

create or replace function public.finir_transfert(p_secret uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare v_ancien uuid; n integer;
begin
  if auth.uid() is null then return 0; end if;
  delete from transferts where secret = p_secret and created_at > now() - interval '1 hour'
    returning ancien_uid into v_ancien;
  if v_ancien is null or v_ancien = auth.uid() then return 0; end if;
  update requetes set client_user_id = auth.uid() where client_user_id = v_ancien;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.preparer_transfert from public, anon;
revoke execute on function public.finir_transfert from public, anon;
grant execute on function public.preparer_transfert to authenticated;
grant execute on function public.finir_transfert to authenticated;

-- ============ 4. Marketplace : avec le badge bleu ============
drop function if exists public.marketplace(text, double precision, double precision, smallint, text);
create function public.marketplace(
  p_metier text default null, p_lat double precision default null, p_lng double precision default null,
  p_commune smallint default null, p_recherche text default null
) returns table (
  id uuid, nom text, photo_url text, metier text, metier_slug text, bio text, type_compte text, entreprise_nom text,
  note_moyenne numeric, nb_avis integer, nb_terminees integer, annees_experience smallint, adresse text, communes text,
  distance_km double precision, en_ligne boolean, derniere_activite timestamptz, disponible boolean, intervient_urgence boolean,
  verif_identite boolean, verif_entreprise boolean, verif_competences boolean, demo boolean,
  prix_min bigint, nb_services integer, nb_realisations integer, apercu text[], certifie boolean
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
    (select array_agg(u) from (select t.url as u from photos_travaux t where t.prestataire_id = p.id order by t.position, t.created_at limit 3) x),
    p.certifie
  from prestataires p join metiers m on m.id = p.metier_id
  where p.statut = 'valide'
    and (p_metier is null or m.slug = p_metier)
    and (p_commune is null or exists (select 1 from prestataire_communes pc where pc.prestataire_id = p.id and pc.commune_id = p_commune))
    and (p_recherche is null or p.nom ilike '%' || p_recherche || '%' or m.nom ilike '%' || p_recherche || '%'
         or exists (select 1 from services_prestataire s where s.prestataire_id = p.id and s.titre ilike '%' || p_recherche || '%'))
  order by p.demo, p.certifie desc, (p.disponible and p.derniere_activite > now() - interval '5 minutes') desc,
    case when p_lat is not null and p.latitude is not null then public.distance_km(p_lat, p_lng, p.latitude, p.longitude) end asc nulls last,
    p.note_moyenne desc nulls last, p.nb_terminees desc
  limit 200;
$$;
grant execute on function public.marketplace to anon, authenticated;
