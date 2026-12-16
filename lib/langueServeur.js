import { cookies } from 'next/headers';
import { langueValide } from '@/lib/traductions';

// Langue choisie par le visiteur (cookie « langue »), français par défaut
export async function lireLangue() {
  const c = await cookies();
  return langueValide(c.get('langue')?.value);
}
