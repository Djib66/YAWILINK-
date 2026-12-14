# Yawilink

Le client trouve un prestataire vérifié près de chez lui et le contacte en 2 clics, sans créer de compte.

Stack : Next.js 15 + Supabase + carte OpenStreetMap (Leaflet).

## Pages

| Adresse | Pour qui | Rôle |
|---|---|---|
| `/` | Client | Accueil : les métiers (27, par catégorie) |
| `/service/[métier]` | Client | Appeler Yawilink 24h/24 ou envoyer une demande écrite (photo + position) |
| `/decouvrir` | Tous | Présentation de Yawilink (services, fonctionnement, FAQ) |
| `/rechercher` | Client | Recherche d'un prestataire par métier, position ou commune |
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

1. Supabase › SQL Editor : exécuter dans l'ordre les fichiers de `supabase/migrations/` (`0001_init.sql`, `0002_geolocalisation.sql`, `0003_profils_exemples.sql`, puis `0004_parcours_client.sql`). Chaque nouveau fichier ajouté plus tard s'exécute une seule fois.
2. Créer son compte sur `/pro/connexion`, puis se donner les droits admin dans SQL Editor :
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'VOTRE_EMAIL';
   ```
3. Variables d'environnement (Vercel ou `.env.local`) : copier `.env.example`.
4. Local : `npm install` puis `npm run dev`.

Option : dans Supabase › Authentication › Sign In / Providers › Email, désactiver « Confirm email » pour que les prestataires n'aient pas à confirmer leur e-mail.

## Géolocalisation

- Le client donne sa position dans sa demande écrite (`/service/...`) : l'admin voit sur la carte les prestataires du métier, du plus proche au plus loin.
- La liste `/prestataires?metier=...` (triée par distance, avec vue carte) existe toujours, mais l'accueil n'y mène plus.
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

## Parcours client v2 : métiers → appel direct ou demande écrite

1. `/` : le client ne voit que les métiers (27, classés par catégorie, avec recherche).
2. `/service/[métier]` : deux options.
   - **Appeler maintenant** (recommandé) : appelle le centre Yawilink 24h/24 (`NEXT_PUBLIC_TELEPHONE_YAWILINK`).
   - **Écrire et envoyer une photo** : description, jusqu'à 3 photos (réduites avant l'envoi), position GPS automatique ou repère, numéro de rappel.
3. Les demandes écrites arrivent dans `/admin`, onglet **Clients** : photos, lien carte, appel / WhatsApp du client, envoi au prestataire par WhatsApp, suivi du statut.

Mise en route : exécuter `supabase/migrations/0004_parcours_client.sql` dans Supabase › SQL Editor, puis ajouter `NEXT_PUBLIC_TELEPHONE_YAWILINK` aux variables d'environnement.
Pour que l'onglet Clients se mette à jour tout seul : Supabase › Database › Replication › activer Realtime sur la table `requetes`.
