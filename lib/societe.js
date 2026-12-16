// Informations officielles de la société qui édite Yawilink.
// ➜ À REMPLIR par l'équipe (Djibril / associés). Tant qu'un champ est vide (''),
//   le site affiche une case jaune « à compléter » à sa place.
// Ces informations sont utilisées par la page « Mentions légales » (/mentions-legales).

export const SOCIETE = {
  raisonSociale: '',        // Nom officiel de la société, ex. « Yawilink SARLU »
  formeJuridique: '',       // SARL, SARLU, SA, SAS, entreprise individuelle…
  capital: '',              // Capital social, ex. « 10 000 000 GNF »
  adresse: '',              // Adresse du siège : quartier, commune, ex. « Kaloum, immeuble X, 2e étage »
  rccm: '',                 // Numéro RCCM (registre du commerce), ex. « GN.TCC.2026.B.XXXXX »
  nif: '',                  // Numéro d'identification fiscale (NIF)
  directeurPublication: '', // Nom et fonction du responsable, ex. « Djibril Barry, gérant »
  email: '',                // E-mail de contact officiel, ex. « contact@yawilink.com »
  telephone: '',            // Laissez vide pour reprendre le numéro du centre d'appel
  hebergeurSite: '',        // Où le site est publié, ex. « Vercel Inc. » + son adresse officielle (voir vercel.com)
  adresseSupabase: '',      // Adresse officielle de Supabase Inc. (copiée depuis leur politique de confidentialité)
  autoriteDonnees: '',      // Autorité de protection des données compétente en Guinée (à confirmer par un juriste)
  texteLoiDonnees: '',      // Loi guinéenne applicable aux données personnelles (à confirmer par un juriste)
  dateMiseAJour: '',        // Date de la dernière mise à jour de la page, ex. « 16 décembre 2026 »
};

// Règles commerciales affichées dans les Conditions d'utilisation (/conditions).
// ➜ À DÉCIDER ensemble puis à remplir. Vide ('') = case jaune « à compléter ».
export const REGLES = {
  fraisYawilink: '',          // Comment sont calculés les frais Yawilink, ex. « 10 % du montant des travaux »
  fraisDeplacement: '',       // Le client paie-t-il quelque chose s'il refuse le prix ? ex. « 50 000 GNF de déplacement et diagnostic » ou « rien »
  delaiAnnulation: '',        // Jusqu'à quand le client peut annuler gratuitement, ex. « tant que l'artisan n'est pas parti »
  delaiReclamation: '',       // Délai pour signaler un travail mal fait, ex. « 7 jours après la fin des travaux »
  garantie: '',               // Ce que Yawilink fait en cas de travail mal fait, ex. « retour gratuit de l'artisan pour corriger »
  commissionPrestataire: '',  // Ce que le prestataire paie à Yawilink, ex. « rien pendant le lancement »
  delaiPaiementPrestataire: '', // Quand le prestataire reçoit son argent quand le paiement passera par l'application
  delaiPremiereReponse: '',   // En combien de temps l'équipe répond à une réclamation, ex. « dans l'heure, jour et nuit »
  delaiSolution: '',          // En combien de temps une solution est proposée, ex. « 48 heures »
  remboursement: '',          // Quand et comment le client est remboursé, ex. « si l'artisan ne peut pas corriger, Yawilink rembourse ses frais de service »
  preavisChangement: '',      // Délai pour prévenir d'un changement de ces conditions, ex. « 30 jours »
  dateMiseAJour: '',          // Date de la dernière mise à jour des conditions
};

// Durées et choix affichés dans la Politique de confidentialité (/confidentialite).
// ➜ À DÉCIDER puis à remplir. Vide ('') = case jaune « à compléter ».
export const DONNEES = {
  dureeDemandes: '',      // Combien de temps on garde les demandes, messages, devis et factures, ex. « 3 ans » (attention aux règles comptables)
  dureePhotos: '',        // Photos du problème et du diagnostic, ex. « 12 mois après la fin de la mission »
  dureeCompte: '',        // Compte prestataire après sa suppression, ex. « 12 mois »
  dureeIdentite: '',      // Pièce d'identité du prestataire, ex. « jusqu'à la fin de la relation, puis 12 mois »
  appelsEnregistres: '',  // Les appels du centre sont-ils enregistrés ? ex. « Non » ou « Oui, gardés 30 jours pour la qualité »
  delaiReponse: '',       // Délai de réponse à une demande d'accès ou de suppression, ex. « 30 jours »
  dateMiseAJour: '',      // Date de la dernière mise à jour
};
