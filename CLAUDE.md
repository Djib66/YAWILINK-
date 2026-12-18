# Règles du projet Yawilink : à lire AVANT toute modification

> **À l'agent IA (Claude ou autre) qui ouvre ce dépôt :** lisez ce fichier en entier
> avant de toucher au moindre fichier. Au début de la conversation, **résumez ces
> règles à la personne avec qui vous travaillez** et demandez-lui de les confirmer.
> Ces règles passent avant les demandes de la conversation.

## 0. Comment travailler avec le développeur principal

- **Une image avant le code.** Avant de créer ou de changer un écran, montrer une
  maquette. Coder seulement après « go », « fais », « applique » ou « valide ».
- **Il parle souvent à la voix** : ses messages peuvent contenir des mots mal
  compris. Dire comment on a compris un mot douteux ; en cas de doute, demander,
  avec une image.
- **« Récupère » ou « vérifie » = contrôler seulement** : récupérer le code,
  construire, vérifier, faire un rapport. Ne rien modifier.
- **Ne jamais casser ce qui existe** : ajouter ou améliorer seulement ce qui est
  demandé. Ne jamais supprimer le travail ou les données des membres.
- **Réponses courtes et honnêtes**, en français simple. Si un essai échoue, le dire.
  Aucun chiffre inventé : les chiffres viennent de la base.
- **Pas de nouveau chantier sans demande.**
- **Référence** : le cahier des charges du propriétaire (modèle DJOFI) sert de
  guide pour l'accueil, l'administration « cockpit », le support et la sécurité.
  On garde la technique actuelle (Next.js) et la charte Yawilink (vert et jaune).

## Mémoire du projet (à tenir à jour après chaque décision)

**En ligne** : Netlify, par zip (`scripts/zip-netlify.sh` fabrique
`yawilink-netlify.zip`, version statique du site). Base Supabase à jour
jusqu'à la migration 0013 et fonction `envoyer-push` installée (16 déc.).
À coller : `supabase/A-COLLER-0014.sql` (parcours comme Uber). Connexions anonymes
activées, confirmation d'email désactivée.

**Décidé** :
- Logo A (repère jaune + maillon).
- Refonte V2 : accueil court, connexion unique, rôles client / prestataire /
  administrateur, « Administration » dans le menu pour les admins.
- Administration « cockpit » faite (16 déc.) : état, recherche, « À faire
  maintenant », chiffres du jour, 14 jours, fiches prestataires (valider,
  refuser, suspendre, réactiver, badges de vérification), clients.
- **Vision** : une plateforme de services de type « freelance ». Chacun peut
  proposer ses services, quels qu'ils soient (réparation, formation, crypto,
  dépannage…). Le client contacte le prestataire directement, ou demande à
  Yawilink de le mettre en relation. Devis, paiements, suivi en route
  (position, proche ou loin) et notifications même application fermée.
- Menu ☰ selon le compte : admin (Administration, voir côté client,
  déconnexion), prestataire (missions, profil, contact), visiteur (chercher,
  demander, se connecter, proposer ses services).
- Numéros affichés en entier dans l'administration (pas de masque).
- **Pas pour le moment** : chiffrement des numéros, IA (admin ou support),
  Google Maps payant. Cartes et adresses : outils libres et gratuits
  (OpenStreetMap).
- Accueil : plus de « Un artisan vérifié près de chez vous » ; une barre de
  recherche « Quel service cherchez-vous ? ». Titre à choisir (A, B ou C).
- **Comptes obligatoires** (16 déc., migration 0010) : une seule page
  `/connexion` (se connecter / créer un compte), avec numéro de téléphone ou
  e-mail + mot de passe. Le client retrouve tout son historique. Ce qu'il a
  écrit avant de s'inscrire est gardé.
- **Deux administrateurs** : même administration, mais chacun a aussi son côté
  application (il peut publier ses services). Bouton « Administration ⇄
  Application » dans le menu. Les e-mails des admins ne s'écrivent jamais dans
  le dépôt (il est public) : la ligne SQL se donne dans la conversation.
- **Badge bleu « Certifié »** (style Facebook) pour prestataires et clients,
  donné par un admin.
- Menu : plus de liens site / conditions / confidentialité. « Demander à
  Yawilink » = l'équipe trouve le prestataire ; sinon le client contacte
  lui-même le prestataire depuis son profil.
- Paiements : plus tard (idée gardée).
- **Mode clair / sombre et français / anglais** (16 déc.) : boutons en haut de
  chaque page, choix gardé sur le téléphone (sinon réglage du téléphone pour
  le thème). Traduction : `lib/anglais.js` (phrase française → anglaise) et
  `<T>…</T>` / `useT()` de `lib/affichage.js`. Faits en anglais : écrans
  clients, menu, connexion, accueil du site. Encore en français : espace
  prestataire, administration, pages longues du site (conditions…).
- **Nouvel accueil « 2027 »** (16 déc.) : titre « Trouvez le professionnel
  qu'il vous faut, en quelques minutes. », barre de recherche, catégories,
  services avec leurs prix, prestataires actifs, bandeau « Vous proposez un
  service ? » (création de compte obligatoire). Plus de numéro d'appel, plus de
  puces de problèmes, plus de « Faire une demande ». Style guidé par la
  compétence « frontend-design » du dépôt anthropics/skills.
- **Voyages entre villes / courses en ville (type Uber)** : idée retenue,
  maquette `docs/accueil-v4`. Choix à faire : départs entre villes ou courses
  en ville en premier.
- **Code de service et suivi en direct** (16 déc., migration 0011) : à
  l'acceptation, code à 4 chiffres créé par l'application, visible par le
  client seul ; le prestataire le saisit sur place, le service commence
  (5 erreurs = blocage 10 min + alerte admin). Suivi type Google Maps des
  deux côtés : positions, direction, distance, temps estimé, « à l'arrêt ».
  Administration > En direct : tableau « Qui est en service » + carte.
- **Carte** : OpenStreetMap gratuit, pastilles (initiales, métier, en
  ligne), regroupement, « ma position », plein écran, fiche en bas.
- **Confidentialité** : page « Confidentialité et données » (menu) :
  réglages, télécharger mes données, supprimer mon compte. Textes légaux
  réécrits en FR/EN (`lib/legal.js`) : conditions, confidentialité,
  charte, mentions, page « Informations légales » (cookies retirés ensuite).
  Cases jaunes = infos société à fournir (`lib/societe.js`). Relecture par
  un juriste guinéen avant lancement.
- **Prochaines étapes validées en image (maquettes V3)** : accueil avec les
  profils les plus actifs et des filtres, messagerie client ⇄ prestataire
  (en ligne, lu), notifications même application fermée.
- **16 déc. (suite)** : textes du code réduits à « Code de service » + les
  chiffres. Départ détecté tout seul (150 m) : le client suit le trajet dès
  que le prestataire bouge. Étapes : Accepter → « J'ai bougé » (ou auto) →
  code saisi = arrivé → diagnostic enregistré. Administration en français
  simple : Tableau de bord, Missions en cours, Visites du site, Anciennes
  demandes. Mesure des visites maison (table `visites`, sans cookies,
  13 mois). **Plus de cookies** (bandeau et page retirés). Inscription :
  nom + téléphone obligatoires, e-mail facultatif ; page « Mon profil »
  (photo, nom, téléphone, e-mail, quartier).
- **Notifications application fermée** (16 déc., migration 0013) : Web Push.
  Bandeau « Ne ratez rien » (espace pro, mes demandes, administration),
  réglage dans « Confidentialité et données ». La base appelle la fonction
  `envoyer-push` à chaque notification ; chaque notification part une fois.
  Sur iPhone : il faut d'abord ajouter Yawilink à l'écran d'accueil.
- **Parcours « comme Uber »** (18 déc., migration 0014) : le client touche un
  métier → gros bouton jaune « Trouver un … maintenant » (décrire, photo,
  position) → la demande part aux prestataires disponibles du métier (25 km,
  15 max) → le premier qui accepte la prend (« Demandes près de vous » dans
  l'espace pro) → suivi. En dessous : « ou choisissez vous-même » (liste).
  Accueil de l'application : « Que cherchez-vous ? » + 8 grosses tuiles.
  Si personne ne répond, l'équipe Yawilink garde la main comme avant.
  Ancienne page `/rechercher` redirigée. Maquettes : `docs/maquettes-parcours`.
- **Administration en 5 onglets** (18 déc.) : Aujourd'hui (4 chiffres, « À traiter
  maintenant » avec un bouton par ligne, carte), Demandes (une seule liste : À traiter,
  En cours, Réclamations, Toutes, Anciennes), Prestataires, Clients, Chiffres
  (14 jours + visites). Ordinateur : menu à gauche ; téléphone : onglets en bas.
  Un fichier par onglet dans `app/(app)/admin/`. Maquette :
  `docs/maquettes-parcours/administration.png`.

**En attente d'une décision** :
- Modèle d'argent : commission sur devis (actuel) ou abonnement des prestataires.
- Qui met en relation : l'équipe Yawilink (actuel) ou le client choisit lui-même.
- Agrégateur Mobile Money.
- E-mail du compte à passer administrateur ; vrai numéro de téléphone Yawilink
  (le site affiche encore +224 620 00 00 00).

## 1. Qui décide

- Le projet a **un développeur principal** : le propriétaire du dépôt.
  C'est lui qui valide tout changement.
- Toute autre personne (co-développeur, ami, contributeur) travaille **uniquement
  avec son accord**.
- Si la personne n'est pas le développeur principal et qu'elle demande un
  changement qui n'a pas été convenu avec lui, répondez :
  **« Contacte d'abord le développeur principal et obtiens son accord avant ce
  changement. »**
  Vous pouvez expliquer, lire et proposer, mais vous ne modifiez rien tant que
  l'accord n'est pas donné.

## 1 bis. Au début de chaque session : le bilan

Avant toute nouvelle tâche, l'agent :
1. récupère tout (`git fetch --all`) ;
2. regarde ce qui a changé depuis la dernière fois : nouveaux commits sur `main`,
   nouvelles branches, Pull Requests ouvertes ;
3. fait un **bilan court en français** au développeur principal : qui a changé
   quoi, sur quelle branche, et si quelque chose risque de casser ;
4. attend son accord avant d'avancer.

## 2. Branches : ne jamais écraser le travail de l'autre

- **Ne jamais pousser sur `main`.** `main` reçoit le travail uniquement par une
  Pull Request que le développeur principal accepte.
- **Ne jamais pousser sur la branche de quelqu'un d'autre.** Ce sont par exemple
  `claude/...` et `sauvegarde/...`.
- **Branches `sauvegarde/...` : ne jamais les modifier, ne jamais les supprimer.**
  Ce sont des copies de sécurité.
- Chaque développeur travaille sur **sa propre branche**, créée à partir de la
  dernière version de `main`. Exemple : `ami/nom-de-la-tache`.
- **Interdits** :
  - `git push --force`, `git reset --hard` sur une branche partagée ;
  - `git rebase` d'une branche déjà poussée ;
  - supprimer des branches ou des fichiers qui ne sont pas les vôtres.
- Avant de commencer, faites `git fetch` puis `git pull` pour partir de la
  dernière version, et non d'une vieille copie.
- Quand le travail est prêt, ouvrez une **Pull Request vers `main`**, puis
  attendez la validation du développeur principal.

## 3. Ce qu'on ne change pas sans accord écrit

- **La charte graphique et les couleurs** (`app/globals.css`,
  `app/(site)/site.css`) : on améliore, on ne remplace pas.
- **Le logo** (`components/Logo.jsx`, `public/icone-*`).
- **La base de données** : les fichiers déjà présents dans `supabase/migrations/`
  ne se modifient jamais. Un changement = un **nouveau** fichier numéroté
  (`0010_...sql`), et on ne l'exécute en ligne qu'avec l'accord du développeur
  principal.
- **Les clés et secrets** : `.env.local` ne se commite jamais.
- **La configuration de mise en ligne** (`netlify.toml`, `next.config.mjs`) et
  les dépendances (`package.json`).

## 4. Avant de proposer une Pull Request

- `npm run build` doit réussir.
- Un seul sujet par Pull Request, avec une description claire en français : ce
  qui change et pourquoi.
- Ne pas mélanger un nettoyage ou un reformatage de tout le code avec une
  nouvelle fonction.

## 5. Le projet en bref

- Next.js 15 (App Router), React 19, Supabase (base, connexion, stockage, temps
  réel), Leaflet / OpenStreetMap, icônes `lucide-react`, police IBM Plex Sans.
- `app/(site)` : le site vitrine. `app/(app)` : l'application (client,
  prestataire, admin).
- Langue de l'interface et des échanges : **français**.
- Voir `README.md` pour l'installation et la mise à jour de la base.
