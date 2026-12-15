-- Yawilink — 0008 : nouveaux métiers « Cuisinier / Traiteur » et « Photographe / Vidéaste »
-- À exécuter dans Supabase (SQL Editor), après 0007. Peut être relancé sans risque.

insert into public.metiers (slug, nom, icone, categorie, ordre) values
  ('cuisine', 'Cuisinier / Traiteur', '🍲', 'services', 245),
  ('photographe', 'Photographe / Vidéaste', '📷', 'services', 248)
on conflict (slug) do update
  set nom = excluded.nom, icone = excluded.icone, categorie = excluded.categorie, ordre = excluded.ordre;
