// Outils partagés par la marketplace : présence, prix des services, envoi de photos
import { supabase } from '@/lib/supabase';
import { compresserImage } from '@/lib/images';

// « En ligne » si l'application du prestataire a donné signe de vie il y a moins de 5 minutes
export function presence(derniere) {
  if (!derniere) return { enLigne: false, texte: 'Hors ligne' };
  const min = Math.floor((Date.now() - new Date(derniere).getTime()) / 60000);
  if (min < 5) return { enLigne: true, texte: 'En ligne' };
  if (min < 60) return { enLigne: false, texte: `Vu il y a ${min} min` };
  const h = Math.floor(min / 60);
  if (h < 24) return { enLigne: false, texte: `Vu il y a ${h} h` };
  const j = Math.floor(h / 24);
  return { enLigne: false, texte: j === 1 ? 'Vu hier' : j < 30 ? `Vu il y a ${j} jours` : 'Absent depuis longtemps' };
}

export const UNITES = {
  a_partir: 'à partir de',
  forfait: 'forfait',
  heure: 'par heure',
  jour: 'par jour',
  m2: 'le m²',
  devis: 'sur devis',
};

const gnfCourt = (n) => `${Math.round(Number(n)).toLocaleString('fr-FR').replace(/ | /g, ' ')} GNF`;

export function prixService(s) {
  if (s.unite === 'devis' || !s.prix) return 'Sur devis';
  if (s.unite === 'a_partir') return `À partir de ${gnfCourt(s.prix)}`;
  return `${gnfCourt(s.prix)} ${UNITES[s.unite] ? `· ${UNITES[s.unite]}` : ''}`;
}

export function prixDepuis(prix) {
  return prix ? `dès ${gnfCourt(prix)}` : null;
}

// Envoi d'une photo réduite dans le bucket public « photos » (dossier du compte)
export async function envoyerPhotoPublique(uid, fichier) {
  const blob = await compresserImage(fichier, 1600, 0.78);
  const chemin = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error('Envoi de la photo impossible. Vérifiez votre connexion.');
  return supabase.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
}
