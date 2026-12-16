# Yawilink

> **Vous développez sur ce projet ?** Lisez d’abord [CLAUDE.md](CLAUDE.md) : les règles de travail à deux (branches, accord du développeur principal).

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
| `/pro` | Prestataire | Ses missions Yawilink et ses demandes directes |
| `/pro/mission/[id]` | Prestataire | Mission : accepter, diagnostic (texte + photos), devis, facture |
| `/mes-demandes`, `/mes-demandes/[id]` | Client | Espace client : suivi en direct, carte, devis à accepter, facture, messages |
| `/mission/[jeton]` | Client | Lien de secours : devis et facture sans connexion |
| `/admin` | Admin | Valider les dossiers, voir les demandes, traiter les plaintes |

## Mise en route

1. Supabase › SQL Editor : exécuter dans l'ordre les fichiers de `supabase/migrations/` (`0001_init.sql`, `0002_geolocalisation.sql`, `0003_profils_exemples.sql`, `0004_parcours_client.sql`, `0005_missions.sql`, `0006_application.sql`, `0007_etapes_confirmees.sql`, puis `0008_nouveaux_metiers.sql`). Chaque nouveau fichier ajouté plus tard s'exécute une seule fois.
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

## Site vitrine et application

| Adresse | Quoi |
|---|---|
| `/` | **Site vitrine** : présentation de Yawilink (accueil, services, fonctionnement, prestataires, FAQ) |
| `/services`, `/comment-ca-marche`, `/devenir-prestataire`, `/a-propos`, `/contact` | Pages du site |
| `/app` | **Application client** : les métiers, puis appel ou demande avec photo |
| `/pro` | Application prestataire |
| `/admin` | Back-office (lien « Connexion admin » en bas du site) |

Le site est dans `app/(site)` avec sa feuille de style `app/(site)/site.css` et ses composants `components/site/`. Les écrans de téléphone du site sont dessinés en HTML (`components/site/Maquettes.jsx`), sans photo de banque d'images.

## Trois espaces : client, prestataire, back-office

| Espace | Pages | En-tête |
|---|---|---|
| Client | `/` (accueil : les métiers), `/service/…`, `/mes-demandes` | clair, onglets en bas : Accueil · Mes demandes · Appeler 24h/24 |
| Prestataire | `/pro`, `/pro/mission/[id]` | vert foncé « Espace prestataire », onglets : Mes missions · Appeler Yawilink |
| Back-office | `/admin` (onglet « En direct » en premier) | noir « Back-office » |

**Menu « ⋮ » en haut à gauche** (dans les 3 espaces) :
- Client : Accueil, Mes demandes, Appeler Yawilink (le client n'a jamais de compte à créer).
- Prestataire : « Se connecter en tant que prestataire », « Devenir prestataire ».
- Admin : lien « Connexion admin » tout en bas du site (`/admin/connexion`). Il n'est pas dans le menu.

**Accès au back-office** : créez un compte sur `/admin/connexion`, puis dans Supabase › SQL Editor :
```sql
insert into public.admins (user_id) select id from auth.users where email = 'votre@email';
```
Sans cela, `/admin` affiche « Ce compte n'a pas accès au back-office ».

**Bouton « Appeler »** : il ouvre une fenêtre avec le numéro, « Appeler maintenant » et « Copier le numéro ». Sur ordinateur, un lien d'appel n'ouvre rien : la fenêtre affiche donc le numéro. Réglez le vrai numéro dans `.env.local` : `NEXT_PUBLIC_TELEPHONE_YAWILINK=+224…`, puis relancez `npm run dev`.

## Ordre de travail (décidé ensemble)

1. **D'abord le site vitrine** (`app/(site)`) : textes, design, pages. On le termine avant tout le reste.
2. **Ensuite l'application** (`app/(app)`) : comportement côté client, prestataire et back-office.

Règles de langage du site : parler simplement, comme on parle en Guinée. On dit « la solution à votre problème », « l'artisan le plus proche », jamais « le bon pro » ni « trouver un pro ». L'appel téléphonique passe avant l'application (bouton « Appeler » en premier, l'application = « Faire une demande en ligne »).

Parcours de paiement affiché sur le site : diagnostic sur place → prix proposé → Yawilink vérifie → le client confirme dans l'application → travaux → le client paie à la fin → facture dans l'application.

## Nouveaux métiers (0008)

`0008_nouveaux_metiers.sql` ajoute **Cuisinier / Traiteur** et **Photographe / Vidéaste** (catégorie Services). Ils sont aussi dans `lib/metiers.js`. Pour ajouter un métier plus tard : l'ajouter dans `lib/metiers.js` **et** dans une nouvelle migration SQL (même `slug`).

## Étapes confirmées et devis validé par Yawilink (0007)

1. Le prestataire appuie **« J'ai bougé »**. Une bulle animée lui demande de confirmer, puis affiche « C'est noté ». Le client et le back-office le voient aussitôt.
2. Il appuie **« Je suis arrivé »**. Chez le client, une bulle animée demande : « Il est bien là ? » → **Oui, il est arrivé** / **Pas encore**. Si c'est « Pas encore », l'équipe et le prestataire sont prévenus. Le back-office peut aussi confirmer à la place du client, après l'avoir appelé.
3. Diagnostic, puis devis : le devis part **d'abord chez Yawilink**. Dans l'onglet « En direct », l'équipe ajoute les **frais Yawilink** (10 % proposés, modifiables) et l'envoie au client, ou le renvoie au prestataire pour correction.
4. Le client voit le devis avec une ligne « Frais de service Yawilink », l'accepte, puis suit les travaux et reçoit la facture.
5. Le back-office voit toutes les missions en direct : barre d'étapes, heures, carte des prestataires en route. Une bulle s'affiche à chaque étape franchie.

## Tout dans l'application (sans WhatsApp)

WhatsApp n'est plus utilisé entre client et prestataire. Seul l'admin garde des boutons WhatsApp facultatifs pour joindre quelqu'un.

- **Compte client automatique** : à sa première demande, le téléphone du client reçoit un compte (connexion anonyme Supabase), sans formulaire. Il retrouve tout dans « Mes demandes ». À activer : Supabase › Authentication › Sign In / Providers › **Allow anonymous sign-ins**.
- **Étapes en direct** : demande reçue → prestataire trouvé → en route (carte en direct) → arrivé → diagnostic et devis (le client accepte dans l'application) → travaux → terminé, la facture arrive dans l'espace du client.
- **Messagerie** dans chaque demande : client, prestataire et équipe Yawilink.
- **Notifications** (cloche en haut) : nouvelle mission pour le prestataire, chaque étape pour le client, nouvelles demandes et refus pour l'admin, validation du dossier pour le prestataire.
- Depuis la fiche d'un prestataire, « Envoyer ma demande » crée une mission envoyée directement à ce prestataire.
- Temps réel : `0006_application.sql` ajoute les tables à la publication `supabase_realtime`.

## Missions des prestataires (diagnostic, devis, facture)

1. Admin › onglet Clients : « Envoyer à un prestataire ». Il reçoit une notification dans son espace pro.
2. `/pro/mission/[id]` : il **accepte** (ou refuse : la demande revient à l'admin avec le motif), **part** (sa position est partagée avec le client), signale son **arrivée**, fait le **diagnostic** (texte + 3 photos), puis le **devis** (lignes pièce / main-d'œuvre / déplacement, total en GNF).
3. Le client accepte ou refuse le devis dans son espace. Refusé : le prestataire peut le modifier et le renvoyer.
4. Le prestataire **commence les travaux**, puis **termine** : la **facture** (numéro `YL-année-00001`) arrive dans l'espace du client, imprimable en PDF. L'admin voit l'étape, le montant et la facture de chaque demande.

Paiement Orange Money / MTN MoMo : prochaine étape (pour l'instant le client paie le prestataire directement).

`0005_missions.sql` corrige aussi un bug de `0001` : les notes des clients et le nombre d'interventions des prestataires n'étaient jamais enregistrés.

## Mise à jour de la base (à faire une fois)

La base en ligne n'a que les migrations 0001 et 0002. Dans Supabase › SQL Editor, collez tout le fichier
`supabase/A-EXECUTER-UNE-FOIS.sql` (migrations 0003 à 0009 réunies, testées sans erreur), puis « Run ».
Ensuite, dans Authentication : activer « Allow anonymous sign-ins » et désactiver « Confirm email ».

## Marketplace (0009)

- `/prestataires` : tous les prestataires validés, filtres par catégorie et métier, recherche, « en ligne maintenant », liste ou carte.
- `/p/[id]` : profil public : présentation, particulier ou entreprise, badges de vérification, services et prix, réalisations (avant / après), avis, demande directe.
- `/pro/profil` : le prestataire gère sa photo, sa présentation, ses services, ses réalisations et sa disponibilité.
- Présence : l'application du prestataire signale « en ligne » chaque minute (`signaler_presence`).
- Vérifications (`verif_identite`, `verif_entreprise`, `verif_competences`) : seule l'équipe peut les changer.
- Avis et réclamations reliés aux missions : `noter_mission`, `reclamer_mission`.

## Application installable

Manifest complet, icônes, service worker (`public/sw.js`), page `/hors-ligne`. Dès la première visite, une fenêtre propose
d'installer Yawilink (bouton officiel sur Android, explication en 2 gestes sur iPhone). Installée, elle s'ouvre en plein écran.
