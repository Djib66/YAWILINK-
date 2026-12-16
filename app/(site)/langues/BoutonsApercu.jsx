'use client';
import { LANGUES } from '@/lib/traductions';
import { changerLangue } from '@/components/site/ChoixLangue';

// Voir le site dans une langue, même si elle n'est pas encore validée
export default function BoutonsApercu({ langue }) {
  const voir = (code) => changerLangue(code, '/');
  return (
    <div className="s-boutons" style={{ margin: '24px 0' }}>
      {LANGUES.map((l) => (
        <button key={l.code} type="button" onClick={() => voir(l.code)} className={`s-btn ${l.code === langue ? 's-btn-vert' : 's-btn-blanc'}`}>
          Voir l'accueil en {l.nom}
        </button>
      ))}
    </div>
  );
}
