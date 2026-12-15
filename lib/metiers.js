// Liste des métiers affichés au client.
// Elle est dans le code (et pas seulement dans la base) pour que l'accueil
// s'affiche tout de suite, même avec une connexion lente.
// Les mêmes "slug" sont créés dans la table metiers (migration 0002).

export const CATEGORIES = [
  { id: 'auto', nom: 'Auto & moto' },
  { id: 'maison', nom: 'Maison & bâtiment' },
  { id: 'appareils', nom: 'Appareils & électronique' },
  { id: 'personne', nom: 'Beauté & couture' },
  { id: 'services', nom: 'Services' },
];

export const METIERS = [
  // Auto & moto
  { slug: 'mecanique', nom: 'Mécanicien', icone: '🔧', categorie: 'auto', exemples: ['Le moteur chauffe', 'La voiture ne démarre pas', 'Bruit anormal', 'Problème de freins'] },
  { slug: 'vulcanisation', nom: 'Vulcanisateur', icone: '🛞', categorie: 'auto', exemples: ['Pneu crevé', 'Changer un pneu', 'Pas de roue de secours'] },
  { slug: 'remorquage', nom: 'Dépanneuse', icone: '🚛', categorie: 'auto', exemples: ['Voiture immobilisée', 'Accident', 'Remorquer jusqu\'au garage'] },
  { slug: 'electricite-auto', nom: 'Électricien auto', icone: '🔋', categorie: 'auto', exemples: ['Batterie à plat', 'Les phares ne marchent pas', 'Démarreur'] },

  // Maison & bâtiment
  { slug: 'electricite', nom: 'Électricien', icone: '⚡', categorie: 'maison', exemples: ['Plus de courant', 'Prise qui chauffe', 'Installer des lampes'] },
  { slug: 'plomberie', nom: 'Plombier', icone: '🚰', categorie: 'maison', exemples: ['Fuite d\'eau', 'WC bouché', 'Installer un robinet'] },
  { slug: 'soudure', nom: 'Soudeur', icone: '🔥', categorie: 'maison', exemples: ['Portail cassé', 'Grille de fenêtre', 'Réparer une structure'] },
  { slug: 'maconnerie', nom: 'Maçon', icone: '🧱', categorie: 'maison', exemples: ['Mur fissuré', 'Petits travaux', 'Construction'] },
  { slug: 'menuiserie', nom: 'Menuisier', icone: '🪚', categorie: 'maison', exemples: ['Porte qui ferme mal', 'Fabriquer un meuble', 'Réparer un lit'] },
  { slug: 'peinture', nom: 'Peintre', icone: '🎨', categorie: 'maison', exemples: ['Peindre une chambre', 'Façade', 'Retouches'] },
  { slug: 'carrelage', nom: 'Carreleur', icone: '🔲', categorie: 'maison', exemples: ['Poser du carrelage', 'Carreaux cassés'] },
  { slug: 'vitrerie', nom: 'Vitrier / Alu', icone: '🪟', categorie: 'maison', exemples: ['Vitre cassée', 'Fenêtre alu', 'Porte vitrée'] },
  { slug: 'serrurerie', nom: 'Serrurier', icone: '🔑', categorie: 'maison', exemples: ['Porte bloquée', 'Clé perdue', 'Changer une serrure'] },

  // Appareils & électronique
  { slug: 'climatisation', nom: 'Frigoriste / Clim', icone: '❄️', categorie: 'appareils', exemples: ['La clim ne refroidit pas', 'Frigo en panne', 'Installer une clim'] },
  { slug: 'groupe-electrogene', nom: 'Groupe électrogène', icone: '🔌', categorie: 'appareils', exemples: ['Le groupe ne démarre pas', 'Entretien', 'Installation'] },
  { slug: 'electromenager', nom: 'Électroménager / TV', icone: '📺', categorie: 'appareils', exemples: ['Télé en panne', 'Machine à laver', 'Ventilateur'] },
  { slug: 'telephone', nom: 'Réparateur téléphone', icone: '📱', categorie: 'appareils', exemples: ['Écran cassé', 'Ne charge plus', 'Batterie'] },
  { slug: 'informatique', nom: 'Informatique', icone: '💻', categorie: 'appareils', exemples: ['Ordinateur lent', 'Écran cassé', 'Installer Internet'] },
  { slug: 'solaire', nom: 'Panneaux solaires', icone: '☀️', categorie: 'appareils', exemples: ['Installation solaire', 'Batterie solaire', 'Panne onduleur'] },

  // Beauté & couture
  { slug: 'coiffure', nom: 'Coiffeur', icone: '💈', categorie: 'personne', exemples: ['Coupe à domicile', 'Barbe'] },
  { slug: 'tresses', nom: 'Coiffeuse / Tresses', icone: '💇🏾‍♀️', categorie: 'personne', exemples: ['Tresses', 'Mèches', 'Coiffure de cérémonie'] },
  { slug: 'couture', nom: 'Tailleur / Couturière', icone: '🧵', categorie: 'personne', exemples: ['Coudre un complet', 'Retouches', 'Tenue de cérémonie'] },
  { slug: 'esthetique', nom: 'Maquillage / Ongles', icone: '💅🏾', categorie: 'personne', exemples: ['Maquillage', 'Pose d\'ongles', 'Henné'] },

  // Services
  { slug: 'menage', nom: 'Ménage', icone: '🧹', categorie: 'services', exemples: ['Grand ménage', 'Ménage régulier', 'Lessive'] },
  { slug: 'cuisine', nom: 'Cuisinier / Traiteur', icone: '🍲', categorie: 'services', exemples: ['Repas de fête', 'Cuisinier à domicile', 'Baptême, mariage'] },
  { slug: 'photographe', nom: 'Photographe / Vidéaste', icone: '📷', categorie: 'services', exemples: ['Couvrir un mariage', 'Cérémonie officielle', 'Baptême, anniversaire, fête', 'Vidéo de l\'événement'] },
  { slug: 'demenagement', nom: 'Déménagement', icone: '📦', categorie: 'services', exemples: ['Déménager', 'Transporter des meubles'] },
  { slug: 'vidange-fosse', nom: 'Vidange de fosse', icone: '🚽', categorie: 'services', exemples: ['Fosse pleine', 'Curage'] },
  { slug: 'livraison', nom: 'Coursier / Livraison', icone: '🛵', categorie: 'services', exemples: ['Livrer un colis', 'Faire une course'] },
];

export function trouverMetier(slug) {
  return METIERS.find((m) => m.slug === slug) || null;
}
