// Traductions du site en langues nationales.
//
// ➜ COMMENT REMPLIR (à faire par des personnes qui parlent et écrivent bien la langue) :
//   - Chaque phrase a sa version française (fr) et une case par langue : sus (soussou), ff (pular), man (malinké).
//   - Écrivez la traduction entre les apostrophes. Si la phrase contient une apostrophe, mettez un \ devant : l\'eau.
//   - Une case vide ('') affiche le français à la place : le site ne casse jamais.
//   - Quand toute une langue est relue et validée, mettez « valide: true » dans LANGUES :
//     le choix de la langue apparaît alors en haut du site pour tout le monde.
//   - Avant validation, on peut voir le résultat sur la page /langues (non affichée dans les menus).

export const LANGUES = [
  { code: 'fr', nom: 'Français', court: 'FR', valide: true },
  { code: 'sus', nom: 'Sosoxui (soussou)', court: 'SUS', valide: false },
  { code: 'ff', nom: 'Pulaar (pular)', court: 'PUL', valide: false },
  { code: 'man', nom: 'Maninkakan (malinké)', court: 'MAN', valide: false },
];

export const CODES_LANGUES = LANGUES.map((l) => l.code);

// Les phrases, regroupées par endroit du site
export const TEXTES = {
  // ----- En-tête et menu -----
  nav_services: { fr: 'Services', sus: '', ff: '', man: '' },
  nav_comment: { fr: 'Comment ça marche', sus: '', ff: '', man: '' },
  nav_devenir: { fr: 'Devenir prestataire', sus: '', ff: '', man: '' },
  nav_apropos: { fr: 'À propos', sus: '', ff: '', man: '' },
  nav_contact: { fr: 'Contact', sus: '', ff: '', man: '' },
  nav_accueil: { fr: 'Accueil', sus: '', ff: '', man: '' },
  nav_suivre: { fr: 'Suivre ma demande', sus: '', ff: '', man: '' },
  espace_prestataire: { fr: 'Espace prestataire', sus: '', ff: '', man: '' },
  appeler: { fr: 'Appeler', sus: '', ff: '', man: '' },
  appeler_24h: { fr: 'Appeler 24h/24', sus: '', ff: '', man: '' },
  demande_en_ligne: { fr: 'Faire une demande en ligne', sus: '', ff: '', man: '' },
  centre_ouvert: { fr: "Centre d'appel ouvert jour et nuit, 7j/7", sus: '', ff: '', man: '' },

  // ----- Haut de la page d'accueil -----
  badge_nouveau: { fr: 'Nouveau', sus: '', ff: '', man: '' },
  badge_lancement: { fr: 'Lancement à Conakry', sus: '', ff: '', man: '' },
  titre_debut: { fr: 'La solution à votre problème,', sus: '', ff: '', man: '' },
  titre_vert: { fr: 'tout près', sus: '', ff: '', man: '' },
  titre_fin: { fr: 'de vous.', sus: '', ff: '', man: '' },
  hero_texte: { fr: "En route, à la maison ou pour votre famille : un seul appel, et Yawilink vous envoie l'artisan vérifié le plus proche. Vous suivez la mission du début jusqu'à la fin et vous recevez la facture dans l'application.", sus: '', ff: '', man: '' },
  appeler_maintenant: { fr: 'Appeler maintenant, 24h/24', sus: '', ff: '', man: '' },
  hero_note: { fr: "Le plus simple, c'est d'appeler : expliquez votre problème, notre équipe s'occupe du reste.", sus: '', ff: '', man: '' },
  garantie_verifies: { fr: 'Artisans vérifiés', sus: '', ff: '', man: '' },
  garantie_inscription: { fr: 'Sans inscription', sus: '', ff: '', man: '' },
  garantie_horaires: { fr: '7j/7, 24h/24', sus: '', ff: '', man: '' },

  // ----- Problèmes (petits boutons du haut) -----
  pb_voiture: { fr: 'Voiture en panne en route', sus: '', ff: '', man: '' },
  pb_eau: { fr: "Fuite ou plus d'eau", sus: '', ff: '', man: '' },
  pb_courant: { fr: 'Plus de courant', sus: '', ff: '', man: '' },
  pb_clim: { fr: 'Clim ou frigo en panne', sus: '', ff: '', man: '' },
  pb_soudure: { fr: 'Portail à souder', sus: '', ff: '', man: '' },
  pb_menuiserie: { fr: 'Porte, lit, meuble', sus: '', ff: '', man: '' },
  pb_coiffure: { fr: 'Coiffure à domicile', sus: '', ff: '', man: '' },
  pb_menage: { fr: 'Femme de ménage', sus: '', ff: '', man: '' },
  pb_cuisine: { fr: 'Cuisinier pour une fête', sus: '', ff: '', man: '' },
  pb_photo: { fr: 'Photographe pour une cérémonie', sus: '', ff: '', man: '' },

  // ----- Où que vous soyez -----
  situations_surtitre: { fr: 'Où que vous soyez', sus: '', ff: '', man: '' },
  situations_titre: { fr: 'Un problème ? Il y a une solution, et elle est tout près.', sus: '', ff: '', man: '' },
  situations_texte: { fr: 'Sur la route, chez vous ou pour un événement en famille : dites-nous ce qui se passe, on trouve la bonne personne.', sus: '', ff: '', man: '' },
  sit_route_titre: { fr: 'Sur la route', sus: '', ff: '', man: '' },
  sit_route_texte: { fr: 'Vous êtes en déplacement et la voiture tombe en panne ? Restez où vous êtes : on vous envoie le mécanicien ou la dépanneuse le plus proche.', sus: '', ff: '', man: '' },
  sit_maison_titre: { fr: 'À la maison ou au bureau', sus: '', ff: '', man: '' },
  sit_maison_texte: { fr: "Plus d'eau, plus de courant, la clim qui chauffe, le portail cassé, la porte qui ne ferme plus : un artisan vérifié arrive vite.", sus: '', ff: '', man: '' },
  sit_famille_titre: { fr: 'Pour vous et votre famille', sus: '', ff: '', man: '' },
  sit_famille_texte: { fr: "Coiffure, tresses, couture, ménage, un cuisinier pour le baptême, un photographe pour le mariage ou une cérémonie officielle : on s'occupe de vous, chez vous.", sus: '', ff: '', man: '' },
  appeler_probleme: { fr: 'Appeler pour ce problème', sus: '', ff: '', man: '' },

  // ----- Bandeau d'appel -----
  bandeau_titre: { fr: 'Le plus rapide : appelez-nous.', sus: '', ff: '', man: '' },
  bandeau_texte: { fr: "Pas besoin de compte ni d'application. Un conseiller vous répond jour et nuit, comprend votre problème et vous envoie l'artisan le plus proche.", sus: '', ff: '', man: '' },

  // ----- Fin de page -----
  fin_titre_1: { fr: 'Un problème ?', sus: '', ff: '', man: '' },
  fin_titre_2: { fr: 'On vous envoie la solution.', sus: '', ff: '', man: '' },
  fin_texte: { fr: "Appelez-nous, jour et nuit. Ou décrivez-le en une minute dans l'application.", sus: '', ff: '', man: '' },
};

export function langueValide(code) {
  return CODES_LANGUES.includes(code) ? code : 'fr';
}

// Renvoie la phrase dans la langue demandée, ou en français si elle n'est pas encore traduite
export function traduire(cle, langue = 'fr') {
  const t = TEXTES[cle];
  if (!t) return cle;
  return t[langue] || t.fr;
}

// Pourcentage de phrases traduites pour une langue
export function avancement(code) {
  const cles = Object.keys(TEXTES);
  return Math.round((cles.filter((c) => TEXTES[c][code]).length / cles.length) * 100);
}
