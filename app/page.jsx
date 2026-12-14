'use client';
import { useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';

function sansAccents(t) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default function Accueil() {
  const [recherche, setRecherche] = useState('');
  const q = sansAccents(recherche.trim());
  const filtres = q ? METIERS.filter((m) => sansAccents(m.nom).includes(q) || m.exemples.some((e) => sansAccents(e).includes(q))) : METIERS;

  return (
    <>
      <div className="entete">
        <span className="logo">Yawilink</span>
        <a href={lienAppel()} className="pastille-appel" aria-label="Appeler Yawilink">📞 24h/24</a>
      </div>

      <div className="pile" style={{ gap: 6 }}>
        <h1>De quoi avez-vous besoin ?</h1>
        <p className="sous">Choisissez un métier. On vous envoie le professionnel le plus proche.</p>
      </div>

      <input
        type="search"
        placeholder="🔍  Mécanicien, fuite d'eau, pneu…"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        aria-label="Chercher un métier"
      />

      {filtres.length === 0 && (
        <p className="vide">Aucun métier trouvé. <a href={lienAppel()}>Appelez-nous</a>, on trouve pour vous.</p>
      )}

      {CATEGORIES.map((c) => {
        const liste = filtres.filter((m) => m.categorie === c.id);
        if (!liste.length) return null;
        return (
          <section key={c.id} className="pile">
            <h2 className="titre-categorie">{c.nom}</h2>
            <div className="grille-metiers">
              {liste.map((m) => (
                <Link key={m.slug} href={`/service/${m.slug}`} className="tuile-metier">
                  <span className="tuile-icone" aria-hidden>{m.icone}</span>
                  <span>{m.nom}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <p className="petit" style={{ marginTop: 'auto', textAlign: 'center', fontSize: 14 }}>
        Vous êtes un professionnel ? <Link href="/pro/connexion" style={{ fontWeight: 600 }}>Rejoignez Yawilink</Link>
      </p>
    </>
  );
}
