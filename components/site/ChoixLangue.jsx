'use client';
import { LANGUES } from '@/lib/traductions';

// Enregistre la langue puis recharge la page (ou ouvre « destination ») pour l'afficher partout
export function changerLangue(code, destination) {
  document.cookie = `langue=${code}; path=/; max-age=31536000; samesite=lax`;
  if (destination) window.location.href = destination;
  else window.location.reload();
}

// Sélecteur de langue de l'en-tête : n'apparaît que lorsqu'au moins une langue nationale est validée
// (ou si le visiteur regarde déjà une langue en aperçu, pour pouvoir revenir au français)
export default function ChoixLangue({ langue }) {
  const proposees = LANGUES.filter((l) => l.valide || l.code === langue);
  if (proposees.length < 2) return null;
  return (
    <label className="s-langue">
      <span className="s-cache-visuel">Langue</span>
      <select value={langue} onChange={(e) => changerLangue(e.target.value)} aria-label="Choisir la langue">
        {proposees.map((l) => <option key={l.code} value={l.code}>{l.court}</option>)}
      </select>
    </label>
  );
}
