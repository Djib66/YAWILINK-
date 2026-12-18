'use client';
import { useState } from 'react';
import Requetes from './Requetes';
import Direct from './Direct';
import Plaintes from './Plaintes';
import Anciennes from './Anciennes';

// Onglet « Demandes » : une seule liste, avec des filtres.
// Les missions en cours et les demandes restent montées : compteurs, bulles et temps réel continuent.
export default function Demandes({ filtre, setFiltre, compteurs, setCompteur }) {
  const [anciennesVues, setAnciennesVues] = useState(false);
  const FILTRES = [
    ['a_traiter', 'À traiter', compteurs.nouvelles],
    ['en_cours', 'En cours', compteurs.missions],
    ['plaintes', 'Réclamations', compteurs.plaintes],
    ['toutes', 'Toutes', 0],
    ['anciennes', 'Anciennes', 0],
  ];
  const choisir = (id) => { if (id === 'anciennes') setAnciennesVues(true); setFiltre(id); };
  const visible = (ok) => ({ display: ok ? 'contents' : 'none' });

  return (
    <>
      <h1 className="adm-titre">Demandes</h1>
      <div className="ck-chips" role="tablist">
        {FILTRES.map(([id, nom, n]) => (
          <button key={id} role="tab" aria-selected={filtre === id} className={filtre === id ? 'on' : ''} onClick={() => choisir(id)}>
            {nom}{n ? <span className="ck-nb">{n}</span> : null}
          </button>
        ))}
      </div>
      <div style={visible(filtre === 'a_traiter' || filtre === 'toutes')}>
        <Requetes filtreExterne={filtre === 'toutes' ? 'toutes' : 'a_traiter'} onCompte={(n) => setCompteur('nouvelles', n)} />
      </div>
      <div style={visible(filtre === 'en_cours')}>
        <Direct integre onCompte={(n) => setCompteur('missions', n)} />
      </div>
      <div style={visible(filtre === 'plaintes')}>
        <Plaintes onCompte={(n) => setCompteur('plaintes', n)} />
      </div>
      {anciennesVues && <div style={visible(filtre === 'anciennes')}><Anciennes /></div>}
    </>
  );
}
