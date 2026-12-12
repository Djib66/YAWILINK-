import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

// Lien WhatsApp à partir d'un numéro guinéen (+224 ajouté si absent)
export function lienWhatsApp(numero, message) {
  let n = String(numero || '').replace(/\D/g, '');
  if (n.length === 9) n = '224' + n;
  return `https://wa.me/${n}?text=${encodeURIComponent(message || '')}`;
}

export function masquerNumero(numero) {
  const n = String(numero || '');
  return n.length > 4 ? n.slice(0, -4).replace(/\d/g, '•') + n.slice(-4) : n;
}

export function initiales(nom) {
  return String(nom || '?').split(/\s+/).map((m) => m[0]).join('').slice(0, 2).toUpperCase();
}
