'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { demanderPosition } from '@/lib/position';
import { Loupe } from '@/components/Icones';

const METIERS = [
  ['mecanique', 'Mécanique / garage'],
  ['electricite', 'Électricité'],
  ['plomberie', 'Plomberie'],
  ['climatisation', 'Climatisation / froid'],
];

// Barre de recherche de la landing : métier + position, puis liste triée par distance
export default function RechercheRapide() {
  const router = useRouter();
  const [metier, setMetier] = useState('mecanique');
  const [attente, setAttente] = useState(false);

  async function chercher() {
    setAttente(true);
    const q = new URLSearchParams({ metier });
    try {
      const p = await demanderPosition();
      q.set('lat', p.lat.toFixed(5));
      q.set('lng', p.lng.toFixed(5));
    } catch { /* sans position : liste de toutes les communes */ }
    router.push(`/prestataires?${q}`);
  }

  return (
    <div className="recherche">
      <label htmlFor="metier-hero" style={{ position: 'absolute', left: -9999 }}>Service recherché</label>
      <select id="metier-hero" value={metier} onChange={(e) => setMetier(e.target.value)}>
        {METIERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
      <button className="btn btn-vert" disabled={attente} onClick={chercher}>
        <Loupe taille={20} /> {attente ? 'Localisation…' : 'Trouver près de moi'}
      </button>
    </div>
  );
}
