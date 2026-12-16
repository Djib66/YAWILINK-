'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { METIERS } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { Telephone, Fleche } from '@/components/Icones';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

// Retire les accents et met en minuscules, pour chercher « electricien » comme « Électricien »
const simple = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Barre « De quoi avez-vous besoin ? » + rangée d'icônes de métiers (inspirée des grands sites occidentaux)
export default function RechercheMetier() {
  const t = useT();
  const router = useRouter();
  const [texte, setTexte] = useState('');

  const resultats = useMemo(() => {
    const q = simple(texte.trim());
    if (!q) return [];
    return METIERS.filter((m) => simple(`${m.nom} ${m.exemples.join(' ')}`).includes(q)).slice(0, 6);
  }, [texte]);

  const valider = (e) => {
    e.preventDefault();
    if (resultats[0]) router.push(`/service/${resultats[0].slug}`);
  };

  return (
    <div className="s-recherche">
      <form className="s-recherche-barre" onSubmit={valider} role="search">
        <label htmlFor="recherche-metier" className="s-recherche-label"><T>De quoi avez-vous besoin ?</T></label>
        <div className="s-recherche-champ">
          <input
            id="recherche-metier"
            type="search"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder={t("Ex. : pneu crevé, fuite d'eau, coiffure, mariage…")}
            autoComplete="off"
          />
          <button type="submit" className="s-btn s-btn-vert" aria-label={t("Chercher")}><T>Chercher</T> <Fleche taille={18} /></button>
        </div>
        {texte.trim() && (
          <ul className="s-recherche-resultats">
            {resultats.map((m) => (
              <li key={m.slug}>
                <Link href={`/service/${m.slug}`}>
                  <IconeMetier slug={m.slug} taille={40} />
                  <span><b><T>{m.nom}</T></b><small>{m.exemples.slice(0, 2).join(' · ')}</small></span>
                </Link>
              </li>
            ))}
            {resultats.length === 0 && (
              <li className="s-recherche-vide">
                <T>Pas trouvé ? Pas de souci :</T> <a href={lienAppel()}><Telephone taille={16} /> <T>appelez-nous</T></a><T>, on trouve la solution.</T>
              </li>
            )}
          </ul>
        )}
      </form>

      <nav className="s-ruban-metiers" aria-label={t("Tous les métiers")}>
        {METIERS.map((m) => (
          <Link key={m.slug} href={`/service/${m.slug}`} className="s-ruban-metier">
            <IconeMetier slug={m.slug} taille={52} className="s-ruban-ico" />
            <span><T>{m.nom}</T></span>
          </Link>
        ))}
      </nav>
      <Link href="/services" className="s-ruban-tous">Voir les {METIERS.length} métiers en détail <Fleche taille={16} /></Link>
    </div>
  );
}
