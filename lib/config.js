// Numéro du centre d'appel Yawilink (24h/24), à définir dans .env.local / Vercel.
// Format conseillé : +224 6XX XX XX XX
export const TELEPHONE_YAWILINK = process.env.NEXT_PUBLIC_TELEPHONE_YAWILINK || '+224 000 00 00 00';

export function lienAppel(numero = TELEPHONE_YAWILINK) {
  return `tel:${String(numero).replace(/[^\d+]/g, '')}`;
}
