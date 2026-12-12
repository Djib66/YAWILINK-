# Yawilink

Le client trouve un prestataire vérifié près de chez lui et le contacte en 2 clics, sans créer de compte.

Stack : Next.js 15 + Supabase + carte OpenStreetMap (Leaflet).

## Pages

| Adresse | Pour qui | Rôle |
|---|---|---|
| `/` | Tous | Landing page (présentation, services, FAQ) |
| `/rechercher` | Client | Choix du métier, position ou commune |
| `/conditions`, `/confidentialite`, `/mentions-legales` | Tous | Pages légales (à compléter : champs surlignés en jaune) |
| `/prestataires` | Client | Liste des prestataires vérifiés |
| `/p/[id]` | Client | Profil, photos, avis, contact WhatsApp |
| `/avis/[token]` | Client | Laisser un avis ou signaler un problème (lien unique) |
| `/suivi/[token]` | Client | Suivre l'arrivée du prestataire en direct (lien WhatsApp) |
| `/pro/connexion` | Prestataire | Créer un compte / se connecter |
| `/pro/inscription` | Prestataire | Envoyer son dossier |
| `/pro` | Prestataire | Ses demandes |
| `/admin` | Admin | Valider les dossiers, voir les demandes, traiter les plaintes |

## Mise en route

1. Supabase › SQL Editor : exécuter dans l'ordre les fichiers de `supabase/migrations/` (`0001_init.sql`, `0002_geolocalisation.sql`, puis `0003_profils_exemples.sql`). Chaque nouveau fichier ajouté plus tard s'exécute une seule fois.
2. Créer son compte sur `/pro/connexion`, puis se donner les droits admin dans SQL Editor :
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'VOTRE_EMAIL';
   ```
3. Variables d'environnement (Vercel ou `.env.local`) : copier `.env.example`.
4. Local : `npm install` puis `npm run dev`.

Option : dans Supabase › Authentication › Sign In / Providers › Email, désactiver « Confirm email » pour que les prestataires n'aient pas à confirmer leur e-mail.

## Géolocalisation

- Le client autorise sa position sur l'accueil : la liste est triée du plus proche au plus loin, avec une vue carte.
- Le prestataire place son atelier sur la carte à l'inscription (modifiable depuis son espace).
- « Je suis en route » : le prestataire partage sa position en direct pour une demande. Le client reçoit un lien `/suivi/...` sur WhatsApp. Le suivi s'arrête quand la demande est terminée. La page du prestataire doit rester ouverte pendant le trajet.
- Les distances sont à vol d'oiseau.

## Travailler à deux

1. Avant de coder : `git pull`.
2. Une branche par changement, puis une Pull Request sur GitHub.
3. L'autre relit et fusionne. Chacun refait `git pull` sur `main`.

## Charte graphique

Voir `docs/charte-graphique.md`. Couleurs et styles dans `app/globals.css`, logo dans `components/Logo.jsx`, icônes dans `components/Icones.jsx`.

## Profils exemples

`0003_profils_exemples.sql` ajoute 9 prestataires marqués « Exemple » pour que la plateforme ne paraisse pas vide. Ils n'ont ni note ni avis, et ne peuvent pas recevoir de demandes. Pour les supprimer : onglet Carte de l'admin, ou `delete from public.prestataires where demo;`.
