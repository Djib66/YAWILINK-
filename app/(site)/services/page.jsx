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

export default function Services() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Nos services</span>
          <h1>{METIERS.length} métiers. Un seul numéro.</h1>
          <p>Choisissez le métier dont vous avez besoin : vous décrivez le problème en une minute, ou vous nous appelez, et nous envoyons le professionnel vérifié le plus proche.</p>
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
      <section className="s-section" style={{ paddingTop: 0 }}>
        <div className="s-conteneur">
          <div className="s-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2>Vous ne trouvez pas votre métier ?</h2>
              <p>Appelez-nous : notre équipe trouve le bon professionnel pour vous.</p>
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
