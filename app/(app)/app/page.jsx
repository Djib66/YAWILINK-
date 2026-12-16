'use client';
import { useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { ChevronRight, PhoneCall, Store } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

function sansAccents(t) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default function Accueil() {
  const t = useT();
  const [recherche, setRecherche] = useState('');
  const q = sansAccents(recherche.trim());
  const filtres = q ? METIERS.filter((m) => sansAccents(m.nom).includes(q) || m.exemples.some((e) => sansAccents(e).includes(q))) : METIERS;

  return (
    <>
      <a href={lienAppel()} className="bandeau-appel">
        <span className="titre-icone" style={{ color: '#fff' }}><PhoneCall size={18} style={{ color: '#fff' }} /> <T>Besoin d'aide tout de suite ?</T></span>
        <b><T>Appelez-nous 24h/24</T></b>
      </a>

      <div className="pile" style={{ gap: 6 }}>
        <h1><T>De quoi avez-vous besoin ?</T></h1>
        <p className="sous"><T>Choisissez un métier. On vous envoie le professionnel le plus proche.</T></p>
      </div>

      <Link href="/prestataires" className="carte carte-lien" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 }}>
        <span className="ico-metier" style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--vert-clair)', color: 'var(--vert)' }}><Store size={22} /></span>
        <span className="pile" style={{ gap: 2, flex: 1 }}>
          <b style={{ fontSize: 15.5 }}><T>Choisir moi-même mon prestataire</T></b>
          <span className="petit"><T>Profils vérifiés, prix, réalisations et avis</T></span>
        </span>
        <ChevronRight size={20} style={{ color: 'var(--gris)' }} />
      </Link>

      <input
        type="search"
        placeholder={t("Mécanicien, fuite d'eau, pneu…")}
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        aria-label={t("Chercher un métier")}
      />

      {filtres.length === 0 && (
        <p className="vide"><T>Aucun métier trouvé.</T> <a href={lienAppel()}><T>Appelez-nous</T></a><T>, on trouve pour vous.</T></p>
      )}

      {CATEGORIES.map((c) => {
        const liste = filtres.filter((m) => m.categorie === c.id);
        if (!liste.length) return null;
        return (
          <section key={c.id} className="pile">
            <h2 className="titre-categorie"><T>{c.nom}</T></h2>
            <div className="grille-metiers">
              {liste.map((m) => (
                <Link key={m.slug} href={`/service/${m.slug}`} className="tuile-metier">
                  <IconeMetier slug={m.slug} taille={46} />
                  <span><T>{m.nom}</T></span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <p className="petit" style={{ marginTop: 'auto', textAlign: 'center', fontSize: 14 }}>
        <T>Vous êtes un professionnel ?</T> <Link href="/connexion?type=prestataire" style={{ fontWeight: 600 }}><T>Rejoignez Yawilink</T></Link>
      </p>
    </>
  );
}
