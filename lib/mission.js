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

// Étapes de la mission, dans l'ordre (voir supabase/migrations/0005_missions.sql)
export const ETAPES = {
  a_accepter: { nom: 'À accepter', court: 'Nouvelle', classe: 'etat-nouvelle' },
  acceptee: { nom: 'Acceptée : faire le diagnostic', court: 'Acceptée', classe: 'etat-en_cours' },
  diagnostic_fait: { nom: 'Diagnostic fait : préparer le devis', court: 'Diagnostic', classe: 'etat-en_cours' },
  devis_envoye: { nom: 'Devis envoyé : en attente du client', court: 'Devis envoyé', classe: 'etat-assignee' },
  devis_accepte: { nom: 'Devis accepté : faire les travaux', court: 'Devis accepté', classe: 'etat-terminee' },
  devis_refuse: { nom: 'Devis refusé : le modifier', court: 'Devis refusé', classe: 'etat-annulee' },
  facturee: { nom: 'Terminée et facturée', court: 'Facturée', classe: 'etat-terminee' },
};

// Les 4 grandes étapes affichées dans la frise
export const FRISE = [
  { id: 'accepter', nom: 'Accepter', etapes: ['a_accepter'] },
  { id: 'diagnostic', nom: 'Diagnostic', etapes: ['acceptee'] },
  { id: 'devis', nom: 'Devis', etapes: ['diagnostic_fait', 'devis_envoye', 'devis_refuse'] },
  { id: 'facture', nom: 'Facture', etapes: ['devis_accepte', 'facturee'] },
];

export function indexFrise(etape) {
  if (etape === 'facturee') return FRISE.length; // tout est fait
  return Math.max(0, FRISE.findIndex((f) => f.etapes.includes(etape)));
}

export function totalLignes(lignes) {
  return lignes.reduce((t, l) => t + (Number(l.quantite) || 0) * (Number(l.prix_unitaire) || 0), 0);
}

export function lienMissionClient(token) {
  return `${typeof window !== 'undefined' ? window.location.origin : ''}/mission/${token}`;
}
