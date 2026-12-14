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
