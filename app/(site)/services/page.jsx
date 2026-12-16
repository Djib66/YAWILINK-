import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { DESCRIPTIONS_CATEGORIES } from '@/lib/site';
import { Fleche, Telephone } from '@/components/Icones';
import { IconeCategorie } from '@/components/site/Icones';
import Apparition from '@/components/site/Apparition';

export const metadata = {
  title: 'Nos services — Yawilink',
  description: `${METIERS.length} métiers à Conakry : mécanique, électricité, plomberie, climatisation, soudure, coiffure, ménage… Un artisan vérifié près de chez vous.`,
};

// Conseils selon la saison et les moments de la vie (rubrique « prenez soin de… »)
const CONSEILS = [
  { couleur: 'bleu', emoji: '🌧️', titre: 'Avant la saison des pluies', texte: 'Faites vérifier la toiture, les murs fissurés et videz la fosse avant les grosses pluies.', metiers: ['maconnerie', 'vidange-fosse', 'plomberie'] },
  { couleur: 'jaune', emoji: '☀️', titre: 'Pendant la chaleur', texte: 'Une clim bien entretenue refroidit mieux et consomme moins. Pensez aussi au frigo.', metiers: ['climatisation', 'electromenager'] },
  { couleur: 'vert', emoji: '🚗', titre: 'Avant un long voyage', texte: 'Freins, pneus, batterie, huile : un contrôle rapide évite la panne loin de chez vous.', metiers: ['mecanique', 'vulcanisation', 'electricite-auto'] },
  { couleur: 'rouge', emoji: '🎉', titre: 'Avant une cérémonie', texte: 'Mariage, baptême, cérémonie officielle : coiffure, traiteur et photographe au même endroit.', metiers: ['tresses', 'cuisine', 'photographe'] },
];

export default function Services() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Nos services</span>
          <h1>{METIERS.length} métiers. Un seul numéro.</h1>
          <p>Choisissez le métier dont vous avez besoin : vous décrivez le problème en une minute, ou vous nous appelez, et nous envoyons l'artisan vérifié le plus proche.</p>
        </div>
      </section>
      <section className="s-conteneur" style={{ paddingBottom: 96 }}>
        {CATEGORIES.map((c) => {
          const liste = METIERS.filter((m) => m.categorie === c.id);
          return (
            <Apparition key={c.id} className="s-bloc-categorie" id={c.id}>
              <div>
                <h2><span className="s-ico"><IconeCategorie id={c.id} /></span>{c.nom}</h2>
                <p>{DESCRIPTIONS_CATEGORIES[c.id]}</p>
              </div>
              <div className="s-metiers">
                {liste.map((m) => (
                  <Link key={m.slug} href={`/service/${m.slug}`} className="s-metier">
                    <b>{m.nom} <Fleche taille={18} /></b>
                    <span>{m.exemples.slice(0, 3).join(' · ')}</span>
                  </Link>
                ))}
              </div>
            </Apparition>
          );
        })}
      </section>
      <section className="s-section s-section-serree" style={{ paddingTop: 0 }}>
        <div className="s-conteneur">
          <div className="s-titre">
            <span className="s-surtitre">Bon à savoir</span>
            <h2>Prenez soin de votre maison, de votre voiture et de vos fêtes.</h2>
            <p>Un peu d'entretien au bon moment évite les grosses pannes.</p>
          </div>
          <div className="s-conseils">
            {CONSEILS.map((c) => (
              <div key={c.titre} className={`s-conseil ${c.couleur}`}>
                <h3>{c.titre}</h3>
                <p>{c.texte}</p>
                <div className="s-situation-metiers">
                  {c.metiers.map((slug) => {
                    const m = METIERS.find((x) => x.slug === slug);
                    return <Link key={slug} href={`/service/${slug}`}>{m.nom}</Link>;
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="s-section" style={{ paddingTop: 0 }}>
        <div className="s-conteneur">
          <div className="s-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2>Vous ne trouvez pas votre métier ?</h2>
              <p>Appelez-nous : notre équipe trouve la solution pour vous.</p>
            </div>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-jaune"><Telephone taille={18} /> Appeler 24h/24</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
