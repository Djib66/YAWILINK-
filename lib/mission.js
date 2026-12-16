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
  devis_a_valider: { nom: 'Devis chez Yawilink : en cours de validation', court: 'Devis à valider', classe: 'etat-nouvelle' },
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
  { id: 'devis', nom: 'Devis', etapes: ['arrive', 'diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_refuse'] },
  { id: 'travaux', nom: 'Travaux', etapes: ['devis_accepte', 'travaux'] },
  { id: 'facture', nom: 'Facture', etapes: [] },
];

export function indexFrise(etape) {
  if (etape === 'facturee') return FRISE.length; // tout est fait
  return Math.max(0, FRISE.findIndex((f) => f.etapes.includes(etape)));
}

// Étapes affichées aux 3 espaces (client, prestataire, back-office), chacun avec ses mots
export const SUIVI = [
  { id: 'recue', etapes: ['recue', 'a_accepter'], client: 'Demande reçue par Yawilink', pro: 'Mission reçue', admin: 'Demande reçue' },
  { id: 'acceptee', etapes: ['acceptee'], client: 'Prestataire trouvé', pro: "J'ai accepté la mission", admin: 'Mission acceptée' },
  { id: 'en_route', etapes: ['en_route'], client: 'Le prestataire a bougé', pro: "J'ai bougé", admin: 'Le prestataire a bougé' },
  { id: 'arrive', etapes: ['arrive'], client: 'Le prestataire est arrivé', pro: 'Je suis arrivé', admin: 'Prestataire arrivé' },
  { id: 'diagnostic', etapes: ['diagnostic_fait'], client: 'Diagnostic fait', pro: 'Diagnostic fait', admin: 'Diagnostic fait' },
  { id: 'devis', etapes: ['devis_a_valider', 'devis_envoye', 'devis_refuse'], client: 'Devis reçu', pro: 'Devis envoyé', admin: 'Devis (frais Yawilink)' },
  { id: 'accord', etapes: ['devis_accepte'], client: "J'ai accepté le devis", pro: 'Devis accepté par le client', admin: 'Devis accepté' },
  { id: 'travaux', etapes: ['travaux'], client: 'Travaux en cours', pro: 'Travaux commencés', admin: 'Travaux en cours' },
  { id: 'facture', etapes: ['facturee'], client: 'Terminé · facture reçue', pro: 'Terminé · facture envoyée', admin: 'Terminé · facturé' },
];
// Ancien nom, gardé pour les pages qui l'utilisent
export const SUIVI_CLIENT = SUIVI.map((s) => ({ ...s, nom: s.client }));

const ORDRE = ['recue', 'a_accepter', 'acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_refuse', 'devis_accepte', 'travaux', 'facturee'];
export function rangEtape(etape) { return ORDRE.indexOf(etape ?? 'recue'); }

// Messages des bulles animées quand une étape arrive en direct
export const BULLES = {
  client: {
    acceptee: 'Un prestataire a accepté votre demande',
    code_valide: 'Le prestataire a saisi votre code : le service a commencé',
    en_route: 'Le prestataire a bougé : il arrive !',
    arrive: 'Le prestataire dit qu\'il est arrivé',
    diagnostic_fait: 'Diagnostic fait',
    devis_envoye: 'Votre devis est prêt',
    travaux: 'Les travaux ont commencé',
    facturee: 'Travaux terminés : votre facture est là',
  },
  pro: {
    devis_envoye: 'Yawilink a envoyé votre devis au client',
    devis_accepte: 'Le client a accepté le devis',
    devis_refuse: 'Le client a refusé le devis',
    arrivee_confirmee: 'Le client confirme votre arrivée',
    arrivee_contestee: 'Le client dit que vous n\'êtes pas encore arrivé',
  },
  admin: {
    recue: 'Nouvelle demande',
    acceptee: 'Mission acceptée',
    en_route: 'Le prestataire a bougé',
    arrive: 'Le prestataire est arrivé',
    arrivee_confirmee: 'Le client confirme l\'arrivée',
    arrivee_contestee: 'Arrivée contestée par le client',
    code_valide: 'Code de service validé : service commencé',
    code_bloque: 'Code de service : 5 erreurs, saisie bloquée',
    diagnostic_fait: 'Diagnostic fait',
    devis_a_valider: 'Devis à valider : ajoutez vos frais',
    devis_accepte: 'Devis accepté par le client',
    devis_refuse: 'Devis refusé par le client',
    travaux: 'Travaux commencés',
    facturee: 'Mission terminée et facturée',
  },
};

// Frais Yawilink proposés par défaut : 10 % du devis du prestataire, arrondis à 500 GNF
export const TAUX_FRAIS = 0.10;
export function fraisParDefaut(montant) { return Math.round((Number(montant) || 0) * TAUX_FRAIS / 500) * 500; }

export function totalLignes(lignes) {
  return lignes.reduce((t, l) => t + (Number(l.quantite) || 0) * (Number(l.prix_unitaire) || 0), 0);
}

export function lienMissionClient(token) {
  return `${typeof window !== 'undefined' ? window.location.origin : ''}/mission/${token}`;
}

// Le client ne voit pas l'étape interne « devis chez Yawilink » : pour lui, le diagnostic est fait
export function etapeVue(etape, role) {
  return role === 'client' && etape === 'devis_a_valider' ? 'diagnostic_fait' : etape;
}
