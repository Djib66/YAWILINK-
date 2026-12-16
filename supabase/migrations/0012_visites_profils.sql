-- 0012 : mesure des visites, profil complet des membres
-- À exécuter une fois, après 0011. Ne supprime aucune donnée.
--
-- 1. Chaque page vue est comptée (page, date, appareil, page d'origine), sans outil extérieur.
--    Seuls les administrateurs voient les chiffres.
-- 2. Profil complet : e-mail, quartier, photo.

-- ============ 1. Visites ============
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

-- Enregistrer une visite (tout le monde) : 1 page vue par visiteur et par page toutes les 30 secondes au plus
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

-- Chiffres pour l'administration : par jour (30 jours), pages les plus vues, origines, appareils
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

-- Les visites de plus de 13 mois sont effacées à chaque calcul des chiffres
create or replace function public.nettoyer_visites()
returns void language sql security definer set search_path = public as $$
  delete from visites where created_at < now() - interval '13 months';
$$;
revoke execute on function public.nettoyer_visites from public, anon;
grant execute on function public.nettoyer_visites to authenticated;

-- ============ 2. Profil complet ============
alter table public.profils
  add column if not exists email text check (char_length(email) <= 120),
  add column if not exists quartier text check (char_length(quartier) <= 80),
  add column if not exists photo_url text;
