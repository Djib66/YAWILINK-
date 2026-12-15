import { lienAppel } from '@/lib/config';
import Link from 'next/link';
import { Bouclier, Fleche, Repere, Telephone } from '@/components/Icones';
import { Coeur, Globe, Etincelle } from '@/components/site/Icones';
import Apparition from '@/components/site/Apparition';

export const metadata = {
  title: 'À propos — Yawilink',
  description: 'Yawilink est née à Conakry pour rendre simple, rapide et sûr l\'accès aux artisans et prestataires de confiance.',
};

export default function APropos() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">À propos</span>
          <h1>Nous rendons le savoir-faire de nos artisans accessible à tous.</h1>
          <p>Yawilink est née à Conakry d'un constat simple : trouver rapidement un artisan fiable reste trop compliqué. On cherche un numéro, on attend, on négocie sans savoir. Nous avons décidé de changer ça.</p>
        </div>
      </section>

      <section className="s-section s-fond-blanc">
        <div className="s-conteneur">
          <Apparition>
            <p className="s-citation">Notre mission : qu'en cas de panne, chaque habitant puisse obtenir <em>la solution à son problème, tout près</em>, en quelques minutes, au juste prix, et en toute confiance.</p>
          </Apparition>
        </div>
      </section>

      <section className="s-section">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Nos valeurs</span>
            <h2>Ce qui nous guide</h2>
          </Apparition>
          <div className="s-valeurs">
            {[
              [<Bouclier key="i" />, 'La confiance', 'Chaque prestataire est vérifié. Chaque prix est annoncé avant les travaux. Chaque mission est suivie par notre équipe.'],
              [<Coeur key="i" />, 'Le respect des artisans', 'Nous valorisons le travail des artisans guinéens : plus de clients, des outils modernes, une réputation qui se construit.'],
              [<Etincelle key="i" />, 'La simplicité', 'Pas de formulaire compliqué, pas de compte pour les clients : un appel ou une photo suffit.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-pilier" delai={i * 80}><span className="s-ico">{ico}</span><h3>{titre}</h3><p>{texte}</p></Apparition>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section s-pro">
        <div className="s-conteneur s-split">
          <div className="s-titre" style={{ marginBottom: 0 }}>
            <span className="s-surtitre">Notre ambition</span>
            <h2>Conakry aujourd'hui. Toute la Guinée demain.</h2>
            <p>Nous commençons par les 5 communes de la capitale, avec les métiers les plus demandés. Puis Kindia, Labé, Kankan et les autres grandes villes, avec le paiement Mobile Money intégré.</p>
          </div>
          <div className="s-avantages" style={{ gridTemplateColumns: '1fr', marginBottom: 0 }}>
            <div className="s-avantage"><span className="s-ico"><Repere taille={28} /></span><h3>Local d'abord</h3><p>Des repères que tout le monde connaît, des communes par leur nom, un numéro guinéen joignable jour et nuit.</p></div>
            <div className="s-avantage"><span className="s-ico"><Globe taille={28} /></span><h3>Des standards internationaux</h3><p>Suivi en direct, devis et factures numériques, données protégées : le meilleur des plateformes de service, pensé pour la Guinée.</p></div>
          </div>
        </div>
      </section>

      <section className="s-section">
        <div className="s-conteneur">
          <div className="s-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2>Rejoignez l'aventure.</h2>
              <p>Comme client ou comme artisan, Yawilink se construit avec vous.</p>
            </div>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-jaune"><Telephone taille={18} /> Appeler Yawilink</a>
              <Link href="/devenir-prestataire" className="s-btn s-btn-contour-clair">Devenir prestataire</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
