// Outils partagés par l'espace pro, la page client /mission/[token] et l'admin

export function gnf(montant) {
  if (montant == null || Number.isNaN(Number(montant))) return '—';
  return `${Math.round(Number(montant)).toLocaleString('fr-FR').replace(/ | /g, ' ')} GNF`;
}

export const CATEGORIES_LIGNE = {
  main_oeuvre: "Main-d'œuvre",
  piece: 'Pièce',
  deplacement: 'Déplacement',
  autre: 'Autre',
};

// Étapes de la mission (voir supabase/migrations/0005 et 0006)
export const ETAPES = {
  a_accepter: { nom: 'À accepter', court: 'Nouvelle', classe: 'etat-nouvelle' },
  acceptee: { nom: 'Acceptée : partez chez le client', court: 'Acceptée', classe: 'etat-en_cours' },
  en_route: { nom: 'En route vers le client', court: 'En route', classe: 'etat-en_cours' },
  arrive: { nom: 'Sur place : faites le diagnostic', court: 'Sur place', classe: 'etat-en_cours' },
  diagnostic_fait: { nom: 'Diagnostic fait : préparez le devis', court: 'Diagnostic', classe: 'etat-en_cours' },
  devis_envoye: { nom: 'Devis envoyé : en attente du client', court: 'Devis envoyé', classe: 'etat-assignee' },
  devis_accepte: { nom: 'Devis accepté : commencez les travaux', court: 'Devis accepté', classe: 'etat-terminee' },
  devis_refuse: { nom: 'Devis refusé : modifiez-le', court: 'Devis refusé', classe: 'etat-annulee' },
  travaux: { nom: 'Travaux en cours', court: 'Travaux', classe: 'etat-en_cours' },
  facturee: { nom: 'Terminée et facturée', court: 'Facturée', classe: 'etat-terminee' },
};

// Frise du prestataire : 5 grandes étapes
export const FRISE = [
  { id: 'accepter', nom: 'Accepter', etapes: ['a_accepter'] },
  { id: 'trajet', nom: 'Trajet', etapes: ['acceptee', 'en_route'] },
  { id: 'devis', nom: 'Devis', etapes: ['arrive', 'diagnostic_fait', 'devis_envoye', 'devis_refuse'] },
  { id: 'travaux', nom: 'Travaux', etapes: ['devis_accepte', 'travaux'] },
  { id: 'facture', nom: 'Facture', etapes: [] },
];

export function indexFrise(etape) {
  if (etape === 'facturee') return FRISE.length; // tout est fait
  return Math.max(0, FRISE.findIndex((f) => f.etapes.includes(etape)));
}

// Suivi vu par le client : chaque ligne s'allume quand l'étape est atteinte
export const SUIVI_CLIENT = [
  { id: 'recue', nom: 'Demande reçue par Yawilink', etapes: ['recue'] },
  { id: 'trouve', nom: 'Prestataire trouvé', etapes: ['acceptee'] },
  { id: 'en_route', nom: 'Le prestataire est en route', etapes: ['en_route'] },
  { id: 'arrive', nom: 'Le prestataire est arrivé', etapes: ['arrive'] },
  { id: 'devis', nom: 'Diagnostic et devis', etapes: ['diagnostic_fait', 'devis_envoye', 'devis_refuse'] },
  { id: 'accord', nom: 'Devis accepté', etapes: ['devis_accepte'] },
  { id: 'travaux', nom: 'Travaux en cours', etapes: ['travaux'] },
  { id: 'facture', nom: 'Terminé · facture reçue', etapes: ['facturee'] },
];

const ORDRE = ['recue', 'a_accepter', 'acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_envoye', 'devis_refuse', 'devis_accepte', 'travaux', 'facturee'];
export function rangEtape(etape) { return ORDRE.indexOf(etape ?? 'recue'); }

export function totalLignes(lignes) {
  return lignes.reduce((t, l) => t + (Number(l.quantite) || 0) * (Number(l.prix_unitaire) || 0), 0);
}

export function lienMissionClient(token) {
  return `${typeof window !== 'undefined' ? window.location.origin : ''}/mission/${token}`;
}
