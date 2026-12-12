-- Yawilink — schéma initial
-- Clients sans compte. Prestataires et admins avec compte (Supabase Auth).

-- ============ Tables de référence ============
create table public.metiers (
  id smallserial primary key,
  slug text unique not null,
  nom text not null,
  actif boolean not null default true
);

create table public.communes (
  id smallserial primary key,
  nom text unique not null,
  ville text not null default 'Conakry'
);

insert into public.metiers (slug, nom) values
  ('mecanique', 'Mécanique'),
  ('electricite', 'Électricité'),
  ('plomberie', 'Plomberie'),
  ('climatisation', 'Climatisation');

insert into public.communes (nom) values
  ('Kaloum'), ('Dixinn'), ('Matam'), ('Ratoma'), ('Matoto');

-- ============ Admins ============
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ============ Prestataires ============
create type public.statut_prestataire as enum ('en_attente', 'valide', 'refuse', 'suspendu');

create table public.prestataires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  nom text not null,
  whatsapp text not null,
  metier_id smallint not null references public.metiers(id),
  photo_url text,
  piece_identite_path text,           -- fichier dans le bucket privé "identites"
  statut public.statut_prestataire not null default 'en_attente',
  motif_refus text,
  note_moyenne numeric(2,1),
  nb_avis integer not null default 0,
  nb_terminees integer not null default 0,
  created_at timestamptz not null default now(),
  valide_le timestamptz
);

create table public.prestataire_communes (
  prestataire_id uuid references public.prestataires(id) on delete cascade,
  commune_id smallint references public.communes(id),
  primary key (prestataire_id, commune_id)
);

create table public.photos_travaux (
  id uuid primary key default gen_random_uuid(),
  prestataire_id uuid not null references public.prestataires(id) on delete cascade,
  url text not null,
  created_at timestamptz not null default now()
);

-- Un prestataire ne peut pas changer lui-même son statut ni ses compteurs
create or replace function public.proteger_champs_prestataire()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() then
    new.statut := old.statut;
    new.motif_refus := old.motif_refus;
    new.valide_le := old.valide_le;
    new.note_moyenne := old.note_moyenne;
    new.nb_avis := old.nb_avis;
    new.nb_terminees := old.nb_terminees;
  end if;
  return new;
end $$;

create trigger trg_proteger_prestataire
before update on public.prestataires
for each row execute function public.proteger_champs_prestataire();

-- ============ Demandes (clients sans compte) ============
create type public.statut_demande as enum ('nouvelle', 'en_cours', 'terminee', 'annulee');

create table public.demandes (
  id uuid primary key default gen_random_uuid(),
  prestataire_id uuid not null references public.prestataires(id) on delete cascade,
  client_telephone text not null,
  besoin text not null check (char_length(besoin) between 3 and 1000),
  commune_id smallint references public.communes(id),
  statut public.statut_demande not null default 'nouvelle',
  avis_token uuid unique not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  terminee_le timestamptz
);

create index on public.demandes (prestataire_id, created_at desc);

-- ============ Avis ============
create table public.avis (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid unique not null references public.demandes(id) on delete cascade,
  prestataire_id uuid not null references public.prestataires(id) on delete cascade,
  note smallint not null check (note between 1 and 5),
  commentaire text check (char_length(commentaire) <= 1000),
  created_at timestamptz not null default now()
);

-- ============ Plaintes ============
create table public.plaintes (
  id uuid primary key default gen_random_uuid(),
  demande_id uuid not null references public.demandes(id) on delete cascade,
  message text not null check (char_length(message) between 3 and 1000),
  traitee boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ Fonctions publiques (sans compte) ============

-- Le client envoie une demande à un prestataire validé
create or replace function public.creer_demande(
  p_prestataire_id uuid, p_telephone text, p_besoin text, p_commune_id smallint default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not exists (select 1 from prestataires where id = p_prestataire_id and statut = 'valide') then
    raise exception 'Prestataire indisponible';
  end if;
  if p_telephone !~ '^\+?[0-9 ]{8,16}$' then
    raise exception 'Numéro invalide';
  end if;
  -- limite anti-spam : 5 demandes par numéro et par heure
  if (select count(*) from demandes where client_telephone = p_telephone
      and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes, réessayez plus tard';
  end if;
  insert into demandes (prestataire_id, client_telephone, besoin, commune_id)
  values (p_prestataire_id, p_telephone, p_besoin, p_commune_id)
  returning id into v_id;
  return v_id;
end $$;

-- Infos affichées sur la page d'avis (lien unique)
create or replace function public.lire_demande_avis(p_token uuid)
returns table (prestataire_nom text, deja_note boolean, terminee boolean)
language sql stable security definer set search_path = public as $$
  select p.nom, exists (select 1 from avis a where a.demande_id = d.id), d.statut = 'terminee'
  from demandes d join prestataires p on p.id = d.prestataire_id
  where d.avis_token = p_token;
$$;

-- Le client laisse un avis via son lien unique
create or replace function public.laisser_avis(p_token uuid, p_note smallint, p_commentaire text default null)
returns void language plpgsql security definer set search_path = public as $$
declare d record;
begin
  select * into d from demandes where avis_token = p_token;
  if not found then raise exception 'Lien invalide'; end if;
  if d.statut <> 'terminee' then raise exception 'Intervention non terminée'; end if;
  if exists (select 1 from avis where demande_id = d.id) then raise exception 'Avis déjà envoyé'; end if;

  insert into avis (demande_id, prestataire_id, note, commentaire)
  values (d.id, d.prestataire_id, p_note, nullif(trim(p_commentaire), ''));

  update prestataires set
    nb_avis = (select count(*) from avis where prestataire_id = d.prestataire_id),
    note_moyenne = (select round(avg(note)::numeric, 1) from avis where prestataire_id = d.prestataire_id)
  where id = d.prestataire_id;
end $$;

-- Le client signale un problème via son lien unique
create or replace function public.signaler_probleme(p_token uuid, p_message text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from demandes where avis_token = p_token;
  if v_id is null then raise exception 'Lien invalide'; end if;
  insert into plaintes (demande_id, message) values (v_id, p_message);
end $$;

-- Le prestataire marque une demande terminée (renvoie le jeton pour le lien d'avis)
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
  return v_token;
end $$;

grant execute on function public.creer_demande, public.lire_demande_avis,
  public.laisser_avis, public.signaler_probleme to anon, authenticated;
grant execute on function public.terminer_demande to authenticated;

-- ============ Sécurité (RLS) ============
alter table public.metiers enable row level security;
alter table public.communes enable row level security;
alter table public.admins enable row level security;
alter table public.prestataires enable row level security;
alter table public.prestataire_communes enable row level security;
alter table public.photos_travaux enable row level security;
alter table public.demandes enable row level security;
alter table public.avis enable row level security;
alter table public.plaintes enable row level security;

-- Référentiels : lecture publique
create policy "lecture publique" on public.metiers for select using (true);
create policy "lecture publique" on public.communes for select using (true);
create policy "admin gere metiers" on public.metiers for all using (public.is_admin()) with check (public.is_admin());

-- Admins
create policy "admin lit admins" on public.admins for select using (public.is_admin());

-- Prestataires
create policy "public voit les valides" on public.prestataires for select
  using (statut = 'valide' or user_id = auth.uid() or public.is_admin());
create policy "inscription" on public.prestataires for insert
  with check (user_id = auth.uid() and statut = 'en_attente');
create policy "modifie son profil" on public.prestataires for update
  using (user_id = auth.uid() or public.is_admin());
create policy "admin supprime" on public.prestataires for delete using (public.is_admin());

-- Zones et photos : publiques si prestataire validé, gérées par le prestataire
create policy "lecture zones" on public.prestataire_communes for select using (
  exists (select 1 from prestataires p where p.id = prestataire_id
          and (p.statut = 'valide' or p.user_id = auth.uid() or public.is_admin())));
create policy "gere ses zones" on public.prestataire_communes for all using (
  exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()))
  with check (exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()));

create policy "lecture photos" on public.photos_travaux for select using (
  exists (select 1 from prestataires p where p.id = prestataire_id
          and (p.statut = 'valide' or p.user_id = auth.uid() or public.is_admin())));
create policy "gere ses photos" on public.photos_travaux for all using (
  exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()))
  with check (exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()));

-- Demandes : le prestataire voit et fait avancer les siennes, l'admin voit tout
create policy "voit ses demandes" on public.demandes for select using (
  public.is_admin() or exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()));
create policy "passe en cours" on public.demandes for update using (
  exists (select 1 from prestataires p where p.id = prestataire_id and p.user_id = auth.uid()))
  with check (statut in ('en_cours', 'annulee'));

-- Avis : lecture publique (les avis sont affichés sur les profils)
create policy "lecture avis" on public.avis for select using (true);
create policy "admin gere avis" on public.avis for delete using (public.is_admin());

-- Plaintes : admin uniquement
create policy "admin plaintes" on public.plaintes for all using (public.is_admin()) with check (public.is_admin());

-- ============ Stockage des fichiers ============
insert into storage.buckets (id, name, public) values
  ('photos', 'photos', true),         -- photo de profil + photos des travaux
  ('identites', 'identites', false)   -- pièces d'identité, admin uniquement
on conflict (id) do nothing;

create policy "photos lecture" on storage.objects for select using (bucket_id = 'photos');
create policy "photos envoi" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos suppression" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "identite envoi" on storage.objects for insert to authenticated
  with check (bucket_id = 'identites' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "identite lecture admin" on storage.objects for select
  using (bucket_id = 'identites' and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text));
