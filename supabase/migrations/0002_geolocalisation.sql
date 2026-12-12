-- Yawilink — géolocalisation : distance, carte, suivi en direct
-- À exécuter dans Supabase › SQL Editor après 0001_init.sql

-- ============ Positions ============
alter table public.prestataires
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists adresse text;          -- repère : « Carrefour Kipé, face pharmacie »

alter table public.demandes
  add column if not exists client_lat double precision,
  add column if not exists client_lng double precision;

-- Distance à vol d'oiseau en km (formule de haversine)
create or replace function public.distance_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- Prestataires validés d'un métier, du plus proche au plus loin
create or replace function public.prestataires_proches(
  p_metier text, p_lat double precision, p_lng double precision, p_commune smallint default null
) returns table (
  id uuid, nom text, photo_url text, note_moyenne numeric, nb_avis integer,
  latitude double precision, longitude double precision, adresse text,
  distance_km double precision, communes text
) language sql stable as $$
  select p.id, p.nom, p.photo_url, p.note_moyenne, p.nb_avis, p.latitude, p.longitude, p.adresse,
    case when p.latitude is null then null
         else round(public.distance_km(p_lat, p_lng, p.latitude, p.longitude)::numeric, 1)::double precision end,
    (select string_agg(c.nom, ', ' order by c.nom) from prestataire_communes pc join communes c on c.id = pc.commune_id where pc.prestataire_id = p.id)
  from prestataires p
  join metiers m on m.id = p.metier_id
  where p.statut = 'valide' and m.slug = p_metier
    and (p_commune is null or exists (select 1 from prestataire_communes pc where pc.prestataire_id = p.id and pc.commune_id = p_commune))
  order by 9 asc nulls last, p.note_moyenne desc nulls last;
$$;

grant execute on function public.distance_km, public.prestataires_proches to anon, authenticated;

-- La demande garde la position du client (facultative) pour le suivi
drop function if exists public.creer_demande(uuid, text, text, smallint);

create or replace function public.creer_demande(
  p_prestataire_id uuid, p_telephone text, p_besoin text, p_commune_id smallint default null,
  p_lat double precision default null, p_lng double precision default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not exists (select 1 from prestataires where id = p_prestataire_id and statut = 'valide') then
    raise exception 'Prestataire indisponible';
  end if;
  if p_telephone !~ '^\+?[0-9 ]{8,16}$' then
    raise exception 'Numéro invalide';
  end if;
  if (select count(*) from demandes where client_telephone = p_telephone
      and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes, réessayez plus tard';
  end if;
  insert into demandes (prestataire_id, client_telephone, besoin, commune_id, client_lat, client_lng)
  values (p_prestataire_id, p_telephone, p_besoin, p_commune_id, p_lat, p_lng)
  returning id into v_id;
  return v_id;
end $$;

grant execute on function public.creer_demande to anon, authenticated;

-- ============ Suivi en direct ============
-- Activé par le prestataire pour UNE demande en cours, coupé quand elle est terminée.
create table if not exists public.suivis (
  demande_id uuid primary key references public.demandes(id) on delete cascade,
  lat double precision,
  lng double precision,
  actif boolean not null default true,
  maj timestamptz not null default now()
);

alter table public.suivis enable row level security;
create policy "admin voit suivis" on public.suivis for select using (public.is_admin());

-- Le prestataire démarre le suivi : renvoie le jeton pour le lien client /suivi/[token]
create or replace function public.demarrer_suivi(p_demande_id uuid, p_lat double precision, p_lng double precision)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_token uuid;
begin
  select d.avis_token into v_token
  from demandes d join prestataires p on p.id = d.prestataire_id
  where d.id = p_demande_id and p.user_id = auth.uid() and d.statut in ('nouvelle', 'en_cours');
  if v_token is null then raise exception 'Demande introuvable'; end if;

  update demandes set statut = 'en_cours' where id = p_demande_id and statut = 'nouvelle';
  insert into suivis (demande_id, lat, lng, actif, maj) values (p_demande_id, p_lat, p_lng, true, now())
  on conflict (demande_id) do update set lat = excluded.lat, lng = excluded.lng, actif = true, maj = now();
  return v_token;
end $$;

-- Le prestataire envoie sa position pendant le trajet
create or replace function public.maj_position(p_demande_id uuid, p_lat double precision, p_lng double precision)
returns void language plpgsql security definer set search_path = public as $$
begin
  update suivis s set lat = p_lat, lng = p_lng, maj = now()
  from demandes d join prestataires p on p.id = d.prestataire_id
  where s.demande_id = p_demande_id and d.id = s.demande_id
    and p.user_id = auth.uid() and s.actif and d.statut = 'en_cours';
end $$;

-- Le prestataire arrête le suivi
create or replace function public.arreter_suivi(p_demande_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update suivis s set actif = false
  from demandes d join prestataires p on p.id = d.prestataire_id
  where s.demande_id = p_demande_id and d.id = s.demande_id and p.user_id = auth.uid();
end $$;

-- Le client (sans compte) lit le suivi avec son lien
create or replace function public.lire_suivi(p_token uuid)
returns table (prestataire_nom text, lat double precision, lng double precision, maj timestamptz,
               actif boolean, client_lat double precision, client_lng double precision, statut public.statut_demande)
language sql stable security definer set search_path = public as $$
  select p.nom,
    case when s.actif then s.lat end, case when s.actif then s.lng end, s.maj,
    coalesce(s.actif, false) and d.statut = 'en_cours',
    d.client_lat, d.client_lng, d.statut
  from demandes d
  join prestataires p on p.id = d.prestataire_id
  left join suivis s on s.demande_id = d.id
  where d.avis_token = p_token;
$$;

grant execute on function public.demarrer_suivi, public.maj_position, public.arreter_suivi to authenticated;
grant execute on function public.lire_suivi to anon, authenticated;

-- Terminer une demande coupe aussi le suivi
create or replace function public.terminer_demande(p_demande_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_token uuid; v_presta uuid;
begin
  select d.avis_token, d.prestataire_id into v_token, v_presta
  from demandes d join prestataires p on p.id = d.prestataire_id
  where d.id = p_demande_id and p.user_id = auth.uid() and d.statut in ('nouvelle', 'en_cours');
  if v_token is null then raise exception 'Demande introuvable'; end if;

  update demandes set statut = 'terminee', terminee_le = now() where id = p_demande_id;
  update prestataires set nb_terminees = nb_terminees + 1 where id = v_presta;
  update suivis set actif = false where demande_id = p_demande_id;
  return v_token;
end $$;
