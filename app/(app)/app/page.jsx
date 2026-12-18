'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { ChevronDown, Search } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

function sansAccents(t) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Les métiers les plus demandés, en grosses tuiles sur l'accueil
const POPULAIRES = ['plomberie', 'electricite', 'mecanique', 'climatisation', 'coiffure', 'menage', 'demenagement', 'telephone'];

function Tuile({ m }) {
  return (
    <Link href={`/service/${m.slug}`} className="tuile-metier">
      <IconeMetier slug={m.slug} taille={46} />
      <span><T>{m.nom}</T></span>
    </Link>
  );
}

// Accueil de l'application : une seule question, puis le métier → la page « Trouver maintenant »
export default function Accueil() {
  const t = useT();
  const [recherche, setRecherche] = useState('');
  const [tout, setTout] = useState(false);

  // Recherche venue de la page d'accueil du site (?q=…)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q');
    if (q) setRecherche(q);
  }, []);

  const q = sansAccents(recherche.trim());
  const trouves = q ? METIERS.filter((m) => sansAccents(m.nom).includes(q) || m.exemples.some((e) => sansAccents(e).includes(q))) : [];
  const populaires = POPULAIRES.map((s) => METIERS.find((m) => m.slug === s)).filter(Boolean);

  return (
    <>
      <h1 style={{ fontSize: 28 }}><T>Que cherchez-vous ?</T></h1>

      <label className="recherche-app">
        <Search size={20} aria-hidden />
        <input
          type="search"
          placeholder={t('Plombier, coiffure, fuite d\'eau…')}
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          aria-label={t('Que cherchez-vous ?')}
        />
      </label>

      {q ? (
        trouves.length > 0
          ? <div className="grille-metiers">{trouves.map((m) => <Tuile key={m.slug} m={m} />)}</div>
          : <p className="vide"><T>Aucun métier trouvé.</T> <Link href="/prestataires"><T>Voir tous les prestataires</T></Link></p>
      ) : (
        <>
          <div className="grille-metiers">{populaires.map((m) => <Tuile key={m.slug} m={m} />)}
            {!tout && (
              <button className="tuile-metier tuile-tout" onClick={() => setTout(true)}>
                <span className="tuile-tout-ico"><ChevronDown size={26} /></span>
                <span><T>Tout voir</T></span>
              </button>
            )}
          </div>

          {tout && CATEGORIES.map((c) => {
            const liste = METIERS.filter((m) => m.categorie === c.id && !POPULAIRES.includes(m.slug));
            if (!liste.length) return null;
            return (
              <section key={c.id} className="pile">
                <h2 className="titre-categorie"><T>{c.nom}</T></h2>
                <div className="grille-metiers">{liste.map((m) => <Tuile key={m.slug} m={m} />)}</div>
              </section>
            );
          })}
        </>
      )}

      <p className="petit" style={{ marginTop: 'auto', textAlign: 'center', fontSize: 14 }}>
        <T>Vous proposez un service ?</T> <Link href="/connexion?mode=inscription&type=prestataire" style={{ fontWeight: 600 }}><T>Rejoignez Yawilink</T></Link>
      </p>
    </>
  );
}
