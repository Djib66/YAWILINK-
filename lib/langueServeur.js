import { cookies } from 'next/headers';
import { langueValide } from '@/lib/traductions';

// Langue choisie par le visiteur (cookie « langue »), français par défaut.
// Version statique (zip) : pas de serveur pour lire le cookie, le site reste en français.
export async function lireLangue() {
  if (process.env.YAWILINK_ZIP === '1') return 'fr';
  const c = await cookies();
  return langueValide(c.get('langue')?.value);
}
