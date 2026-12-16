// Textes légaux de Yawilink, en français et en anglais.
// Les informations officielles (société, délais, durées) viennent de lib/societe.js :
// {{SOCIETE.email|aide en français|aide en anglais}} affiche la valeur, ou une case jaune « à compléter ».
// Version de travail : à faire relire par un juriste guinéen avant le lancement.

const p = (fr, en) => ({ type: 'p', fr, en });
const liste = (items) => ({ type: 'liste', items: items.map(([fr, en]) => ({ fr, en })) });
const sous = (fr, en) => ({ type: 'sous', fr, en });
const s = (id, fr, en, blocs) => ({ id, titre: { fr, en }, blocs });

export const PAGES_LEGALES = [
  { slug: 'conditions', fr: "Conditions d'utilisation", en: 'Terms of use', resume: { fr: 'Comptes, publication des services, devis, code de service, avis, litiges.', en: 'Accounts, listing services, quotes, service code, reviews, disputes.' } },
  { slug: 'confidentialite', fr: 'Politique de confidentialité', en: 'Privacy policy', resume: { fr: 'Données utilisées, position, durée de conservation, vos droits.', en: 'Data we use, location, retention periods, your rights.' } },
  { slug: 'cookies', fr: 'Cookies et stockage', en: 'Cookies and storage', resume: { fr: 'Uniquement ce qui est nécessaire au fonctionnement. Aucun pistage.', en: 'Only what is needed to work. No tracking.' } },
  { slug: 'charte', fr: 'Charte de la communauté', en: 'Community guidelines', resume: { fr: 'Respect, honnêteté des prix, sécurité, contenus interdits.', en: 'Respect, honest pricing, safety, prohibited content.' } },
  { slug: 'mentions-legales', fr: 'Mentions légales', en: 'Legal notice', resume: { fr: 'Éditeur, hébergement, propriété intellectuelle, droit applicable.', en: 'Publisher, hosting, intellectual property, governing law.' } },
];

export const ESSENTIEL = {
  fr: "Yawilink met en relation des clients et des prestataires indépendants. Vos données ne sont jamais vendues. Aucun cookie publicitaire, aucun pistage.",
  en: 'Yawilink connects clients with independent service providers. Your data is never sold. No advertising cookies, no tracking.',
};

// ====================== Conditions d'utilisation ======================
export const CONDITIONS = {
  titre: { fr: "Conditions d'utilisation", en: 'Terms of use' },
  intro: {
    fr: "Les règles qui s'appliquent à toute personne qui utilise Yawilink, comme client ou comme prestataire. En créant un compte, vous les acceptez.",
    en: 'The rules that apply to everyone who uses Yawilink, as a client or as a service provider. By creating an account, you accept them.',
  },
  maj: 'REGLES.dateMiseAJour',
  sections: [
    s('objet', 'Le service Yawilink', 'The Yawilink service', [
      p("Yawilink est une plateforme qui met en relation des personnes qui ont besoin d'un service (les « clients ») et des personnes ou entreprises qui proposent leurs services (les « prestataires ») : réparation, dépannage, transport, formation, beauté, livraison et toute autre activité licite.",
        'Yawilink is a platform that connects people who need a service ("clients") with individuals or businesses offering their services ("providers"): repairs, breakdown assistance, transport, training, beauty, delivery and any other lawful activity.'),
      p("Le client peut contacter directement un prestataire depuis son profil, ou demander à l'équipe Yawilink de trouver le prestataire adapté. Yawilink n'exécute pas les prestations : chaque prestataire est indépendant et responsable de son travail.",
        'Clients can contact a provider directly from their profile, or ask the Yawilink team to find a suitable provider. Yawilink does not perform the services itself: each provider is independent and responsible for their work.'),
    ]),
    s('compte', 'Votre compte', 'Your account', [
      p('Un compte est nécessaire pour demander ou proposer un service. Il se crée avec un numéro de téléphone ou une adresse e-mail et un mot de passe.',
        'An account is required to request or offer a service. It is created with a phone number or an email address and a password.'),
      liste([
        ['Vous devez avoir au moins 18 ans, ou agir avec l\'accord de votre représentant légal.', 'You must be at least 18 years old, or act with the consent of your legal guardian.'],
        ['Les informations de votre compte doivent être exactes et à jour.', 'Your account information must be accurate and up to date.'],
        ['Votre mot de passe est personnel. Toute action faite depuis votre compte est réputée faite par vous.', 'Your password is personal. Any action taken from your account is deemed to be taken by you.'],
        ['Un seul compte par personne. Les comptes créés pour tromper les autres membres sont supprimés.', 'One account per person. Accounts created to deceive other members are deleted.'],
      ]),
      p("Vous pouvez supprimer votre compte à tout moment depuis « Confidentialité et données » dans le menu.",
        'You can delete your account at any time from "Privacy and data" in the menu.'),
    ]),
    s('services', 'Publier ses services', 'Listing your services', [
      p("Toute personne qui dispose d'un compte peut devenir prestataire et publier ses services, avec une description, des photos de réalisations et un prix indicatif.",
        'Anyone with an account can become a provider and list their services, with a description, photos of past work and an indicative price.'),
      liste([
        ["Le profil n'est visible qu'après vérification par l'équipe Yawilink.", 'A profile is only visible after it has been reviewed by the Yawilink team.'],
        ['Les prix affichés sont indicatifs. Le prix définitif est celui du devis accepté par le client.', 'Listed prices are indicative. The final price is the one in the quote accepted by the client.'],
        ['Le prestataire garantit qu\'il a les compétences, autorisations et assurances nécessaires à son activité.', 'Providers guarantee that they have the skills, permits and insurance required for their activity.'],
        ['Les photos publiées doivent montrer le travail réel du prestataire.', 'Published photos must show the provider\'s own work.'],
      ]),
      p('Le badge bleu « Certifié » est attribué par l\'équipe Yawilink après des vérifications supplémentaires. Il peut être retiré à tout moment.',
        'The blue "Certified" badge is granted by the Yawilink team after additional checks. It can be withdrawn at any time.'),
    ]),
    s('deroulement', 'Déroulement d\'une mission', 'How a job works', [
      liste([
        ['Le client décrit son besoin. Le prestataire accepte ou refuse la mission.', 'The client describes their need. The provider accepts or declines the job.'],
        ["Quand le prestataire part, le client suit son trajet en direct sur la carte. Le client peut aussi partager sa position pour être trouvé plus facilement.", 'When the provider sets off, the client follows their journey live on the map. The client can also share their location to be found more easily.'],
        ["À l'acceptation, l'application génère un code de service à 4 chiffres, visible uniquement par le client.", 'When the job is accepted, the app generates a 4-digit service code, visible only to the client.'],
        ["Sur place, le client donne ce code au prestataire, qui le saisit : le service commence officiellement. Le client ne doit donner son code qu'une fois le prestataire devant lui.", 'On site, the client gives this code to the provider, who enters it: the service officially starts. Clients should only give their code once the provider is in front of them.'],
        ['Le prestataire établit ensuite son diagnostic et son devis. Les travaux commencent seulement après l\'accord du client.', 'The provider then prepares a diagnosis and a quote. Work only starts once the client has agreed.'],
        ['À la fin, une facture est disponible dans l\'application.', 'At the end, an invoice is available in the app.'],
      ]),
    ]),
    s('prix', 'Prix, frais et paiement', 'Prices, fees and payment', [
      p('Le devis indique le détail du prix : main-d\'œuvre, pièces, déplacement, et les frais Yawilink lorsqu\'ils s\'appliquent.',
        'The quote shows the price breakdown: labour, parts, travel, and Yawilink fees where they apply.'),
      liste([
        ['Frais Yawilink : {{REGLES.fraisYawilink|à définir|to be defined}}.', 'Yawilink fees: {{REGLES.fraisYawilink|à définir|to be defined}}.'],
        ['Si le client refuse le devis : {{REGLES.fraisDeplacement|à définir|to be defined}}.', 'If the client declines the quote: {{REGLES.fraisDeplacement|à définir|to be defined}}.'],
        ['Commission du prestataire : {{REGLES.commissionPrestataire|à définir|to be defined}}.', 'Provider commission: {{REGLES.commissionPrestataire|à définir|to be defined}}.'],
      ]),
      p("Pour l'instant, le paiement se fait directement entre le client et le prestataire. Le paiement par Mobile Money dans l'application sera proposé plus tard ; ces conditions seront alors mises à jour.",
        'For now, payment is made directly between the client and the provider. Mobile Money payment in the app will be offered later; these terms will then be updated.'),
    ]),
    s('annulation', 'Annulation', 'Cancellation', [
      p("Le client peut annuler gratuitement {{REGLES.delaiAnnulation|délai à définir|deadline to be defined}}. Un prestataire qui ne peut plus se déplacer doit prévenir le client sans attendre, par la messagerie de la mission.",
        'Clients can cancel free of charge {{REGLES.delaiAnnulation|délai à définir|deadline to be defined}}. A provider who can no longer travel must inform the client without delay through the job messaging.'),
      p('Les annulations répétées ou injustifiées peuvent entraîner la suspension du compte.',
        'Repeated or unjustified cancellations may lead to account suspension.'),
    ]),
    s('reclamation', 'Problème ou réclamation', 'Problems and complaints', [
      p("En cas de problème, le client le signale depuis la mission, dans un délai de {{REGLES.delaiReclamation|délai à définir|period to be defined}}. L'équipe Yawilink répond {{REGLES.delaiPremiereReponse|délai à définir|timeframe to be defined}} et propose une solution {{REGLES.delaiSolution|délai à définir|timeframe to be defined}}.",
        'If something goes wrong, the client reports it from the job page within {{REGLES.delaiReclamation|délai à définir|period to be defined}}. The Yawilink team replies {{REGLES.delaiPremiereReponse|délai à définir|timeframe to be defined}} and proposes a solution {{REGLES.delaiSolution|délai à définir|timeframe to be defined}}.'),
      p('Garantie : {{REGLES.garantie|à définir|to be defined}}. Remboursement : {{REGLES.remboursement|à définir|to be defined}}.',
        'Guarantee: {{REGLES.garantie|à définir|to be defined}}. Refunds: {{REGLES.remboursement|à définir|to be defined}}.'),
      p("Le code de service, les étapes horodatées, les positions pendant le trajet et les messages servent de preuves en cas de désaccord.",
        'The service code, time-stamped steps, locations during the journey and messages serve as evidence in case of disagreement.'),
    ]),
    s('avis', 'Avis et comportement', 'Reviews and conduct', [
      p("Après une mission, le client peut noter le prestataire. Les avis doivent être sincères et porter sur la prestation réelle. Chacun s'engage à respecter la Charte de la communauté.",
        'After a job, the client can rate the provider. Reviews must be honest and relate to the actual service. Everyone agrees to follow the Community guidelines.'),
    ]),
    s('suspension', 'Suspension et suppression', 'Suspension and removal', [
      p("Yawilink peut suspendre ou supprimer un compte, retirer un service ou un avis en cas de non-respect de ces conditions, de fraude, de danger pour d'autres membres ou de demande d'une autorité. Le membre concerné en est informé, sauf obligation légale contraire.",
        'Yawilink may suspend or delete an account, or remove a service or review, in case of breach of these terms, fraud, danger to other members or a request from an authority. The member concerned is informed, unless the law requires otherwise.'),
    ]),
    s('responsabilite', 'Responsabilités', 'Liability', [
      p("Le prestataire est seul responsable de la qualité, de la sécurité et du résultat de son travail. Yawilink vérifie les profils et suit les missions, mais ne peut garantir le résultat d'une prestation qu'il n'exécute pas.",
        'Providers are solely responsible for the quality, safety and outcome of their work. Yawilink reviews profiles and monitors jobs, but cannot guarantee the outcome of a service it does not perform.'),
      p("Yawilink met tout en œuvre pour que le service soit disponible, sans pouvoir garantir une disponibilité permanente (réseau, maintenance, coupures).",
        'Yawilink does its best to keep the service available, but cannot guarantee permanent availability (network, maintenance, outages).'),
    ]),
    s('fin', 'Changements et droit applicable', 'Changes and governing law', [
      p("Ces conditions peuvent évoluer. Les membres sont prévenus dans l'application {{REGLES.preavisChangement|délai à définir|period to be defined}} avant un changement important.",
        'These terms may change. Members are notified in the app {{REGLES.preavisChangement|délai à définir|period to be defined}} before any significant change.'),
      p("Ces conditions sont soumises au droit guinéen. En cas de litige, une solution amiable est recherchée en premier ; à défaut, les tribunaux compétents de Conakry sont saisis.",
        'These terms are governed by Guinean law. In case of dispute, an amicable solution is sought first; failing that, the competent courts of Conakry have jurisdiction.'),
    ]),
  ],
};

// ====================== Politique de confidentialité ======================
export const CONFIDENTIALITE = {
  titre: { fr: 'Politique de confidentialité', en: 'Privacy policy' },
  intro: {
    fr: 'Ce que Yawilink fait de vos informations, pourquoi, avec qui elles sont partagées et comment exercer vos droits.',
    en: 'What Yawilink does with your information, why, who it is shared with and how to exercise your rights.',
  },
  maj: 'DONNEES.dateMiseAJour',
  sections: [
    s('resume', "L'essentiel", 'In short', [
      liste([
        ["Nous utilisons seulement ce qui est nécessaire pour vous mettre en relation et suivre vos missions.", 'We only use what is needed to connect you and follow your jobs.'],
        ["Votre position n'est utilisée que si vous l'autorisez, et seulement pendant une mission.", 'Your location is only used if you allow it, and only during a job.'],
        ['Nous ne vendons jamais vos données et ne faisons pas de publicité ciblée.', 'We never sell your data and do not run targeted advertising.'],
        ["Vous pouvez télécharger vos données ou supprimer votre compte depuis l'application.", 'You can download your data or delete your account from the app.'],
      ]),
    ]),
    s('responsable', 'Responsable', 'Data controller', [
      p("Les données sont gérées par {{SOCIETE.raisonSociale|nom de la société|company name}}, {{SOCIETE.adresse|adresse du siège|registered address}}, Conakry, République de Guinée. Contact : {{SOCIETE.email|e-mail officiel|official email}}.",
        'Data is managed by {{SOCIETE.raisonSociale|nom de la société|company name}}, {{SOCIETE.adresse|adresse du siège|registered address}}, Conakry, Republic of Guinea. Contact: {{SOCIETE.email|e-mail officiel|official email}}.'),
    ]),
    s('collecte', 'Données utilisées', 'Data we use', [
      sous('Pour tous les membres', 'For all members'),
      liste([
        ['Compte : nom, numéro de téléphone ou e-mail, mot de passe (jamais stocké en clair).', 'Account: name, phone number or email, password (never stored in plain text).'],
        ["Réglages : affichage « en ligne », partage de position, notifications.", 'Settings: "online" status, location sharing, notifications.'],
        ['Missions : demandes, photos, messages, devis, factures, avis et réclamations.', 'Jobs: requests, photos, messages, quotes, invoices, reviews and complaints.'],
        ['Code de service : la date et l\'heure de sa validation (le code lui-même est supprimé de l\'affichage une fois utilisé).', 'Service code: the date and time it was validated (the code itself is no longer shown once used).'],
      ]),
      sous('Pour les prestataires', 'For providers'),
      liste([
        ['Profil public : nom, métier, zones, services et prix, photos de réalisations, note.', 'Public profile: name, trade, areas, services and prices, photos of work, rating.'],
        ["Vérification : pièce d'identité et, le cas échéant, documents de l'entreprise. Jamais publiés.", 'Verification: ID document and, where applicable, business documents. Never published.'],
        ["Présence : la dernière activité, si « Afficher en ligne » est activé.", 'Presence: last activity, if "Show online" is enabled.'],
      ]),
    ]),
    s('position', 'Votre position', 'Your location', [
      p("Votre téléphone demande toujours votre accord avant de partager votre position.",
        'Your phone always asks for your consent before sharing your location.'),
      liste([
        ["Prestataire : sa position est partagée avec le client et l'équipe Yawilink entre « J'ai bougé » et le début du service.", 'Provider: their location is shared with the client and the Yawilink team between "I\'m on my way" and the start of the service.'],
        ["Client : sa position est partagée avec le prestataire et l'équipe Yawilink pendant le trajet, s'il l'accepte. Il peut l'arrêter à tout moment.", 'Client: their location is shared with the provider and the Yawilink team during the journey, if they agree. They can stop it at any time.'],
        ["Seule la dernière position est gardée. Elle est effacée à la fin de l'étape de trajet.", 'Only the latest location is kept. It is erased when the journey stage ends.'],
      ]),
    ]),
    s('pourquoi', 'Pourquoi nous les utilisons', 'Why we use it', [
      liste([
        ['Mettre en relation clients et prestataires, et afficher les profils proches.', 'Connect clients and providers, and show nearby profiles.'],
        ['Suivre chaque mission : trajet, code de service, devis, facture.', 'Follow each job: journey, service code, quote, invoice.'],
        ['Vérifier les prestataires et attribuer les badges.', 'Verify providers and grant badges.'],
        ['Traiter les réclamations et prévenir la fraude.', 'Handle complaints and prevent fraud.'],
        ['Vous envoyer les notifications liées à vos missions.', 'Send you notifications about your jobs.'],
      ]),
    ]),
    s('qui', 'Qui voit vos informations', 'Who sees your information', [
      liste([
        ["L'autre personne de la mission : ce qui est utile à la mission (nom, numéro, adresse ou position, messages).", 'The other party to the job: what is useful for the job (name, number, address or location, messages).'],
        ["L'équipe Yawilink (deux administrateurs) : les informations des missions, pour les suivre et vous aider.", 'The Yawilink team (two administrators): job information, to monitor jobs and help you.'],
        ['Le public : uniquement les profils de prestataires validés. Jamais les informations des clients.', 'The public: only approved provider profiles. Never client information.'],
        ["Nos prestataires techniques : hébergement du site, base de données (Supabase), fonds de carte (OpenStreetMap). Certains serveurs sont situés hors de Guinée.", 'Our technical providers: website hosting, database (Supabase), map tiles (OpenStreetMap). Some servers are located outside Guinea.'],
        ['Les autorités, uniquement lorsque la loi l\'exige.', 'Authorities, only when required by law.'],
      ]),
    ]),
    s('duree', 'Durée de conservation', 'Retention', [
      liste([
        ['Demandes, messages, devis et factures : {{DONNEES.dureeDemandes|durée à définir|period to be defined}}.', 'Requests, messages, quotes and invoices: {{DONNEES.dureeDemandes|durée à définir|period to be defined}}.'],
        ['Photos des missions : {{DONNEES.dureePhotos|durée à définir|period to be defined}}.', 'Job photos: {{DONNEES.dureePhotos|durée à définir|period to be defined}}.'],
        ['Compte prestataire après suppression : {{DONNEES.dureeCompte|durée à définir|period to be defined}}.', 'Provider account after deletion: {{DONNEES.dureeCompte|durée à définir|period to be defined}}.'],
        ["Pièce d'identité : {{DONNEES.dureeIdentite|durée à définir|period to be defined}}.", 'ID document: {{DONNEES.dureeIdentite|durée à définir|period to be defined}}.'],
        ['Position pendant le trajet : effacée à la fin du trajet.', 'Location during the journey: erased at the end of the journey.'],
      ]),
    ]),
    s('droits', 'Vos droits', 'Your rights', [
      p("Vous pouvez accéder à vos données, les corriger, les télécharger, vous opposer à une utilisation ou demander leur suppression. La plupart de ces actions se font directement dans « Confidentialité et données ». Pour le reste, écrivez à {{SOCIETE.email|e-mail officiel|official email}} : nous répondons sous {{DONNEES.delaiReponse|délai à définir|timeframe to be defined}}.",
        'You can access, correct and download your data, object to its use or request its deletion. Most of these actions can be done directly in "Privacy and data". For anything else, write to {{SOCIETE.email|e-mail officiel|official email}}: we reply within {{DONNEES.delaiReponse|délai à définir|timeframe to be defined}}.'),
      p("Certaines informations, comme les factures, doivent être conservées plus longtemps lorsque la loi l'impose ; elles sont alors gardées sans votre nom.",
        'Some information, such as invoices, must be kept longer when the law requires it; it is then kept without your name.'),
      p('Texte applicable : {{SOCIETE.texteLoiDonnees|loi guinéenne sur les données personnelles (à confirmer)|Guinean data protection law (to be confirmed)}}. Autorité compétente : {{SOCIETE.autoriteDonnees|à confirmer|to be confirmed}}.',
        'Applicable law: {{SOCIETE.texteLoiDonnees|loi guinéenne sur les données personnelles (à confirmer)|Guinean data protection law (to be confirmed)}}. Competent authority: {{SOCIETE.autoriteDonnees|à confirmer|to be confirmed}}.'),
    ]),
    s('securite', 'Sécurité', 'Security', [
      p("Les échanges sont chiffrés (HTTPS). Dans la base de données, des règles strictes font que chacun ne voit que ce qui le concerne. Le code de service n'est lisible que par le client. Les photos des missions sont stockées dans un espace privé.",
        'All exchanges are encrypted (HTTPS). In the database, strict rules ensure that everyone only sees what concerns them. The service code can only be read by the client. Job photos are stored in a private space.'),
    ]),
    s('changements', 'Changements', 'Changes', [
      p("En cas de changement important, la date ci-dessous est mise à jour et vous êtes prévenu dans l'application.",
        'In case of a significant change, the date below is updated and you are notified in the app.'),
    ]),
  ],
};

// ====================== Cookies et stockage ======================
export const COOKIES = {
  titre: { fr: 'Cookies et stockage', en: 'Cookies and storage' },
  intro: {
    fr: "Yawilink n'utilise aucun cookie publicitaire et aucun outil de pistage. Seules les informations nécessaires au fonctionnement sont gardées sur votre téléphone ou votre ordinateur.",
    en: 'Yawilink uses no advertising cookies and no tracking tools. Only the information needed for the service to work is stored on your phone or computer.',
  },
  maj: 'DONNEES.dateMiseAJour',
  tableau: [
    { nom: 'sb-…-auth-token', fr: 'Votre connexion à votre compte (Supabase).', en: 'Your login session (Supabase).', duree: { fr: "Jusqu'à la déconnexion", en: 'Until you log out' } },
    { nom: 'yawilink-langue', fr: 'La langue choisie (français ou anglais).', en: 'Your chosen language (French or English).', duree: { fr: "Jusqu'à ce que vous l'effaciez", en: 'Until you clear it' } },
    { nom: 'yawilink-theme', fr: 'Le mode clair ou sombre choisi.', en: 'Your chosen light or dark mode.', duree: { fr: "Jusqu'à ce que vous l'effaciez", en: 'Until you clear it' } },
    { nom: 'yawilink-cookies-vu', fr: 'Retient que vous avez lu le bandeau d\'information.', en: 'Remembers that you have read the information banner.', duree: { fr: "Jusqu'à ce que vous l'effaciez", en: 'Until you clear it' } },
    { nom: 'yawilink_position', fr: 'Votre dernière position, pour afficher les prestataires proches.', en: 'Your latest location, to show nearby providers.', duree: { fr: "Jusqu'à la fermeture de l'onglet", en: 'Until the tab is closed' } },
    { nom: 'langue (cookie)', fr: 'La langue choisie sur la page « Langues » du site.', en: 'The language chosen on the website "Languages" page.', duree: { fr: '1 an', en: '1 year' } },
    { nom: 'yawilink-installation-refusee', fr: "Retient que vous avez refusé d'installer l'application, pour ne pas le redemander trop souvent.", en: 'Remembers that you declined to install the app, so you are not asked too often.', duree: { fr: "Jusqu'à ce que vous l'effaciez", en: 'Until you clear it' } },
    { nom: 'yawilink-brouillon:…', fr: 'Le texte de votre demande en cours, pour ne pas le perdre en vous connectant.', en: 'The text of your request in progress, so it is not lost when you log in.', duree: { fr: "Jusqu'à la fermeture de l'onglet", en: 'Until the tab is closed' } },
    { nom: 'Cache hors ligne', fr: "Les fichiers de l'application, pour qu'elle s'ouvre même sans réseau.", en: 'App files, so it opens even without a network.', duree: { fr: 'Remplacé à chaque mise à jour', en: 'Replaced at each update' } },
  ],
  sections: [
    s('pourquoi', 'Pourquoi aucun consentement n\'est demandé', 'Why no consent is requested', [
      p("Ces éléments sont strictement nécessaires au service que vous demandez. Ils ne servent ni à la publicité ni à la mesure d'audience. Le bandeau affiché à votre première visite sert seulement à vous en informer.",
        'These items are strictly necessary for the service you request. They are not used for advertising or audience measurement. The banner shown on your first visit is only there to inform you.'),
    ]),
    s('cartes', 'Cartes', 'Maps', [
      p("Les fonds de carte sont chargés depuis OpenStreetMap. Votre navigateur leur envoie la zone affichée, comme pour toute image d'un site. OpenStreetMap ne dépose pas de cookie publicitaire.",
        'Map tiles are loaded from OpenStreetMap. Your browser sends them the area displayed, as for any image on a website. OpenStreetMap does not set advertising cookies.'),
    ]),
    s('effacer', 'Tout effacer', 'Clearing everything', [
      p("Vous pouvez effacer ces informations à tout moment dans les réglages de votre navigateur (données du site). Vous serez alors déconnecté.",
        'You can clear this information at any time in your browser settings (site data). You will then be logged out.'),
    ]),
  ],
};

// ====================== Charte de la communauté ======================
export const CHARTE = {
  titre: { fr: 'Charte de la communauté', en: 'Community guidelines' },
  intro: {
    fr: 'Yawilink repose sur la confiance entre clients et prestataires. Ces règles protègent chacun.',
    en: 'Yawilink is built on trust between clients and providers. These rules protect everyone.',
  },
  maj: 'REGLES.dateMiseAJour',
  sections: [
    s('respect', 'Respect', 'Respect', [
      liste([
        ['Politesse et respect dans les messages, les appels et sur place.', 'Courtesy and respect in messages, calls and on site.'],
        ["Aucune discrimination, aucun harcèlement, aucune menace.", 'No discrimination, harassment or threats.'],
        ['Respecter les horaires convenus, ou prévenir en cas de retard.', 'Keep to agreed times, or warn if you are late.'],
      ]),
    ]),
    s('honnetete', 'Honnêteté', 'Honesty', [
      liste([
        ['Des prix clairs : le devis détaille ce qui est facturé, sans frais cachés.', 'Clear prices: the quote details what is charged, with no hidden costs.'],
        ['Des photos et des descriptions qui correspondent au travail réel.', 'Photos and descriptions that match the actual work.'],
        ['Des avis sincères, sans échange d\'avis ni avis achetés.', 'Honest reviews, with no review swapping or paid reviews.'],
      ]),
    ]),
    s('securite', 'Sécurité', 'Safety', [
      liste([
        ["Le client donne son code de service seulement quand le prestataire est devant lui.", 'Clients only give their service code when the provider is in front of them.'],
        ["Ne jamais demander ni communiquer un mot de passe ou un code reçu par SMS.", 'Never ask for or share a password or a code received by SMS.'],
        ["Signaler tout comportement dangereux ou suspect depuis la mission.", 'Report any dangerous or suspicious behaviour from the job page.'],
      ]),
    ]),
    s('interdit', 'Contenus et services interdits', 'Prohibited content and services', [
      liste([
        ['Toute activité illégale, contrefaçon, armes, produits dangereux.', 'Any illegal activity, counterfeits, weapons, dangerous goods.'],
        ['Contenus violents, haineux, à caractère sexuel ou trompeurs.', 'Violent, hateful, sexual or misleading content.'],
        ["L'utilisation des informations d'un autre membre en dehors de la mission.", "Using another member's information outside the job."],
        ['Les arnaques, y compris les fausses offres d\'investissement ou de crypto-monnaie.', 'Scams, including fake investment or cryptocurrency offers.'],
      ]),
    ]),
    s('sanctions', 'Sanctions', 'Enforcement', [
      p("Selon la gravité : avertissement, retrait d'un contenu, retrait du badge, suspension ou suppression du compte. Les faits graves peuvent être signalés aux autorités.",
        'Depending on severity: warning, removal of content, removal of the badge, suspension or deletion of the account. Serious matters may be reported to the authorities.'),
    ]),
  ],
};

// ====================== Mentions légales ======================
export const MENTIONS = {
  titre: { fr: 'Mentions légales', en: 'Legal notice' },
  intro: {
    fr: "Les informations officielles sur l'éditeur et l'hébergement du site et de l'application Yawilink.",
    en: 'Official information about the publisher and hosting of the Yawilink website and app.',
  },
  maj: 'SOCIETE.dateMiseAJour',
  fiche: [
    { fr: 'Raison sociale', en: 'Company name', cle: 'SOCIETE.raisonSociale', aide: ['Nom officiel', 'Official name'] },
    { fr: 'Forme juridique', en: 'Legal form', cle: 'SOCIETE.formeJuridique', aide: ['SARL, SARLU, SA…', 'SARL, SARLU, SA…'] },
    { fr: 'Capital', en: 'Share capital', cle: 'SOCIETE.capital', aide: ['Montant en GNF', 'Amount in GNF'] },
    { fr: 'Siège', en: 'Registered office', cle: 'SOCIETE.adresse', aide: ['Adresse, Conakry', 'Address, Conakry'] },
    { fr: 'RCCM', en: 'Trade register (RCCM)', cle: 'SOCIETE.rccm', aide: ['Numéro RCCM', 'RCCM number'] },
    { fr: 'NIF', en: 'Tax ID (NIF)', cle: 'SOCIETE.nif', aide: ['Numéro NIF', 'NIF number'] },
    { fr: 'Directeur de la publication', en: 'Publication director', cle: 'SOCIETE.directeurPublication', aide: ['Nom et fonction', 'Name and role'] },
    { fr: 'Contact', en: 'Contact', cle: 'SOCIETE.email', aide: ['E-mail officiel', 'Official email'] },
  ],
  sections: [
    s('hebergement', 'Hébergement', 'Hosting', [
      liste([
        ['Site internet : {{SOCIETE.hebergeurSite|hébergeur et adresse|host and address}}.', 'Website: {{SOCIETE.hebergeurSite|hébergeur et adresse|host and address}}.'],
        ['Base de données : Supabase Inc., {{SOCIETE.adresseSupabase|adresse officielle|official address}}.', 'Database: Supabase Inc., {{SOCIETE.adresseSupabase|adresse officielle|official address}}.'],
        ['Fonds de carte : © contributeurs OpenStreetMap.', 'Map tiles: © OpenStreetMap contributors.'],
      ]),
    ]),
    s('role', 'Rôle de Yawilink', 'Role of Yawilink', [
      p("Yawilink est une plateforme de mise en relation. Les prestations sont réalisées par des prestataires indépendants, responsables de leur travail. Le détail figure dans les Conditions d'utilisation.",
        'Yawilink is a matchmaking platform. Services are performed by independent providers, who are responsible for their work. Details are set out in the Terms of use.'),
    ]),
    s('propriete', 'Propriété intellectuelle', 'Intellectual property', [
      p("Le nom Yawilink, le logo, les textes et la présentation du site et de l'application appartiennent à l'éditeur. Toute reproduction sans accord écrit est interdite. Les photos publiées par les membres restent leur propriété ; ils autorisent Yawilink à les afficher sur la plateforme.",
        'The Yawilink name, logo, texts and the design of the website and app belong to the publisher. Any reproduction without written consent is prohibited. Photos published by members remain their property; they authorise Yawilink to display them on the platform.'),
    ]),
    s('liens', "Liens vers d'autres sites", 'Links to other websites', [
      p("Le site peut contenir des liens vers d'autres sites (cartes, réseaux sociaux, messageries). Yawilink n'est pas responsable de leur contenu.",
        'The website may contain links to other websites (maps, social networks, messaging apps). Yawilink is not responsible for their content.'),
    ]),
    s('droit', 'Droit applicable', 'Governing law', [
      p("Ces mentions sont soumises au droit guinéen. En cas de litige, une solution amiable est recherchée en premier ; à défaut, les tribunaux compétents de Conakry sont saisis.",
        'This notice is governed by Guinean law. In case of dispute, an amicable solution is sought first; failing that, the competent courts of Conakry have jurisdiction.'),
    ]),
  ],
};
