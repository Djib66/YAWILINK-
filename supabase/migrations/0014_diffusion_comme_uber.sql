-- 0014 : parcours « comme Uber ». La demande du client est envoyée aux prestataires
-- disponibles du métier, les plus proches d'abord ; le premier qui accepte prend la mission.
-- Si personne ne répond, l'équipe Yawilink garde la main comme avant (rien n'est retiré).
-- À exécuter une fois, après 0013. Ne supprime aucune donnée.

-- ============ 1. Les prestataires prévenus pour chaque demande ============
create table if not exists public.offres_mission (
  requete_id uuid not null references public.requetes(id) on delete cascade,
  prestataire_id uuid not null references public.prestataires(id) on delete cascade,
  distance_km double precision,
  vue_le timestamptz,
  ignoree_le timestamptz,
  created_at timestamptz not null default now(),
  primary key (requete_id, prestataire_id)
);
create index if not exists offres_mission_presta_idx on public.offres_mission (prestataire_id, created_at desc);
alter table public.offres_mission enable row level security;
drop policy if exists "presta voit ses offres" on public.offres_mission;
create policy "presta voit ses offres" on public.offres_mission for select using (
  exists (select 1 from public.prestataires p where p.id = prestataire_id and p.user_id = auth.uid()) or public.is_admin());

alter table public.requetes add column if not exists diffusee_le timestamptz;

-- ============ 2. « Prise directe » : le prestataire qui accepte une offre passe tout de suite à « acceptée » ============
create or replace function public.mission_assignee()
returns trigger language plpgsql as $$
begin
  if new.prestataire_id is distinct from old.prestataire_id then
    if new.prestataire_id is not null and coalesce(current_setting('yawilink.prise_directe', true), '') = 'oui' then
      new.etape := 'acceptee';
      new.accepte_le := now();
    else
      new.etape := case when new.prestataire_id is null then null else 'a_accepter' end;
      new.accepte_le := null;
    end if;
  end if;
  return new;
end $$;

-- ============ 3. Le client lance la recherche ============
create or replace function public.diffuser_requete(p_id uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare r requetes; v_metier text; v_n integer; o record;
begin
  select * into r from requetes where id = p_id and (client_user_id = auth.uid() or public.is_admin());
  if not found then raise exception 'Demande introuvable'; end if;
  if r.prestataire_id is not null or r.statut in ('annulee', 'terminee') then return 0; end if;
  select nom into v_metier from metiers where slug = r.metier_slug;

  insert into offres_mission (requete_id, prestataire_id, distance_km)
  select p_id, x.id, x.d from (
    select p.id,
      case when r.latitude is not null and p.latitude is not null
        then public.distance_km(r.latitude, r.longitude, p.latitude, p.longitude) end as d,
      coalesce(p.derniere_activite > now() - interval '30 minutes', false) as actif
    from prestataires p join metiers m on m.id = p.metier_id
    where m.slug = r.metier_slug and p.statut = 'valide' and not p.demo and p.disponible
      and p.user_id is distinct from r.client_user_id
  ) x
  where x.d is null or x.d <= 25
  order by x.actif desc, x.d asc nulls last
  limit 15
  on conflict do nothing;

  for o in select om.prestataire_id, om.distance_km, p.user_id from offres_mission om
           join prestataires p on p.id = om.prestataire_id
           where om.requete_id = p_id and om.created_at > now() - interval '1 minute' loop
    perform notifier(o.user_id, 'Nouvelle demande près de vous · ' || v_metier,
      coalesce(case when o.distance_km is not null then 'À ' || round(o.distance_km::numeric, 1) || ' km. ' end, '') || left(r.description, 120),
      '/pro?offre=' || p_id);
  end loop;

  select count(*) into v_n from offres_mission where requete_id = p_id;
  update requetes set diffusee_le = coalesce(diffusee_le, now()) where id = p_id;
  return v_n;
end $$;
revoke execute on function public.diffuser_requete from public, anon;
grant execute on function public.diffuser_requete to authenticated;

-- Ce que voit le client pendant la recherche (aucun nom, seulement des nombres)
create or replace function public.etat_diffusion(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'prevenus', count(*),
    'vus', count(*) filter (where vue_le is not null),
    'ignores', count(*) filter (where ignoree_le is not null),
    'diffusee_le', (select diffusee_le from requetes where id = p_id))
  from offres_mission
  where requete_id = p_id
    and exists (select 1 from requetes where id = p_id and (client_user_id = auth.uid() or public.is_admin()));
$$;
revoke execute on function public.etat_diffusion from public, anon;
grant execute on function public.etat_diffusion to authenticated;

-- Le client annule tant que personne n'a accepté
create or replace function public.annuler_ma_demande(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update requetes set statut = 'annulee',
    note_admin = concat_ws(E'\n', note_admin, 'Annulée par le client avant acceptation')
  where id = p_id and client_user_id = auth.uid() and prestataire_id is null and statut not in ('annulee', 'terminee');
  if not found then raise exception 'Impossible : un prestataire a déjà accepté. Écrivez-lui ou appelez-le.'; end if;
end $$;
revoke execute on function public.annuler_ma_demande from public, anon;
grant execute on function public.annuler_ma_demande to authenticated;

-- ============ 4. Côté prestataire : demandes proches, accepter, ignorer ============
create or replace function public.mes_offres()
returns table (requete_id uuid, metier text, metier_slug text, description text, repere text,
               distance_km double precision, nb_photos integer, created_at timestamptz, vue boolean)
language sql stable security definer set search_path = public as $$
  select r.id, m.nom, r.metier_slug, r.description, r.repere, om.distance_km,
    coalesce(array_length(r.photos, 1), 0), r.created_at, om.vue_le is not null
  from offres_mission om
  join prestataires p on p.id = om.prestataire_id and p.user_id = auth.uid()
  join requetes r on r.id = om.requete_id
  join metiers m on m.slug = r.metier_slug
  where om.ignoree_le is null and r.prestataire_id is null
    and r.statut not in ('annulee', 'terminee') and r.created_at > now() - interval '24 hours'
  order by r.created_at desc;
$$;
revoke execute on function public.mes_offres from public, anon;
grant execute on function public.mes_offres to authenticated;

create or replace function public.voir_offre(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update offres_mission om set vue_le = coalesce(om.vue_le, now())
  from prestataires p
  where om.requete_id = p_id and om.prestataire_id = p.id and p.user_id = auth.uid();
$$;
revoke execute on function public.voir_offre from public, anon;
grant execute on function public.voir_offre to authenticated;

create or replace function public.ignorer_offre(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update offres_mission om set ignoree_le = now(), vue_le = coalesce(om.vue_le, now())
  from prestataires p
  where om.requete_id = p_id and om.prestataire_id = p.id and p.user_id = auth.uid();
$$;
revoke execute on function public.ignorer_offre from public, anon;
grant execute on function public.ignorer_offre to authenticated;

-- Le premier qui accepte prend la mission ; les autres voient « déjà prise »
create or replace function public.prendre_offre(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_presta uuid;
begin
  select p.id into v_presta from prestataires p
  join offres_mission om on om.prestataire_id = p.id and om.requete_id = p_id
  where p.user_id = auth.uid() and p.statut = 'valide';
  if v_presta is null then raise exception 'Cette demande ne vous a pas été proposée'; end if;

  perform set_config('yawilink.prise_directe', 'oui', true);
  update requetes set prestataire_id = v_presta, statut = 'assignee', etape = 'acceptee', accepte_le = now()
  where id = p_id and prestataire_id is null and statut not in ('annulee', 'terminee');
  if not found then
    perform set_config('yawilink.prise_directe', '', true);
    raise exception 'Trop tard : un autre prestataire a déjà accepté cette demande.';
  end if;
  perform set_config('yawilink.prise_directe', '', true);
  update offres_mission set vue_le = coalesce(vue_le, now()) where requete_id = p_id and prestataire_id = v_presta;
end $$;
revoke execute on function public.prendre_offre from public, anon;
grant execute on function public.prendre_offre to authenticated;

-- Le prestataire voit sa nouvelle offre arriver en direct
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'offres_mission') then
    execute 'alter publication supabase_realtime add table public.offres_mission';
  end if;
end $$;
