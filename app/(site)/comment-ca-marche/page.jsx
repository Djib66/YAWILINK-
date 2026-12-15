import Link from 'next/link';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { FAQ_CLIENTS } from '@/lib/site';
import { Bouclier, Bulle, Coche, Fleche, Repere, Route, Telephone, Etoile } from '@/components/Icones';
import { Camera, Document, Portefeuille } from '@/components/site/Icones';
import { EcranSuivi } from '@/components/site/Maquettes';
import Apparition from '@/components/site/Apparition';

export const metadata = {
  title: 'Comment ça marche — Yawilink',
  description: 'De votre demande à la facture : comment Yawilink vous envoie un artisan vérifié, avec suivi en direct et prix confirmé avant les travaux.',
};

const PARCOURS = [
  [<Camera key="i" taille={28} />, 'Vous nous appelez', 'Appelez notre centre 24h/24 et expliquez votre problème, ou décrivez-le dans l\'application avec une photo. Votre position est ajoutée automatiquement. Aucun compte à créer.', 'Moins d\'une minute'],
  [<Bouclier key="i" taille={28} />, 'Nous trouvons l\'artisan le plus proche', 'Notre équipe sélectionne l\'artisan vérifié le plus proche et le plus adapté à votre besoin, et lui envoie votre demande.', 'Prestataire vérifié'],
  [<Route key="i" taille={28} />, 'Il bouge, vous le suivez', 'Dès qu\'il part, vous êtes prévenu et vous le voyez avancer sur la carte. À son arrivée, vous confirmez qu\'il est bien là d\'un simple appui.', 'Suivi en direct'],
  [<Document key="i" taille={28} />, 'Diagnostic et prix', 'Sur place, il trouve la panne et vous dit ce qu\'il faut réparer et combien ça coûte. Yawilink vérifie le prix, ajoute ses frais de façon visible, et vous l\'envoie dans l\'application.', 'Prix connu à l\'avance'],
  [<Coche key="i" taille={28} />, 'Vous confirmez, il travaille', 'Les travaux ne commencent qu\'après votre accord dans l\'application. Vous voyez quand ils commencent et quand ils sont terminés.', 'Rien sans votre accord'],
  [<Portefeuille key="i" taille={28} />, 'Paiement à la fin et facture', 'Le travail est fini : vous payez, et la facture numérotée arrive dans votre application. Ensuite vous pouvez noter l\'artisan pour aider les autres clients.', 'Mobile Money bientôt'],
];

export default function CommentCaMarche() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Comment ça marche</span>
          <h1>De votre demande à la facture, on s'occupe de tout.</h1>
          <p>Yawilink relie les habitants de Conakry à des artisans vérifiés. Voici, étape par étape, ce qui se passe quand vous faites appel à nous.</p>
          <div className="s-boutons" style={{ marginTop: 32 }}>
            <Link href="/app" className="s-btn s-btn-vert">Faire une demande <Fleche taille={18} /></Link>
            <a href={lienAppel()} className="s-btn s-btn-blanc"><Telephone taille={18} /> {TELEPHONE_YAWILINK}</a>
          </div>
        </div>
      </section>

      <section className="s-section" style={{ paddingTop: 24 }}>
        <div className="s-conteneur s-split">
          <div className="s-parcours">
            {PARCOURS.map(([ico, titre, texte, etiquette], i) => (
              <Apparition key={titre} className="s-parcours-etape" delai={i * 40}>
                <span className="s-parcours-num">{ico}</span>
                <div>
                  <span className="s-surtitre">Étape {i + 1}</span>
                  <h3>{titre}</h3>
                  <p>{texte}</p>
                  <small>{etiquette}</small>
                </div>
              </Apparition>
            ))}
          </div>
          <div style={{ position: 'sticky', top: 120, display: 'flex', justifyContent: 'center' }}>
            <EcranSuivi />
          </div>
        </div>
      </section>

      <section className="s-section s-fond-blanc">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre">Nos engagements</span>
            <h2>Ce que vous pouvez attendre de Yawilink</h2>
          </Apparition>
          <div className="s-confiance">
            {[
              [<Bouclier key="i" />, 'Des pros contrôlés', 'Identité et travaux vérifiés avant toute mission.'],
              [<Repere key="i" />, 'Le plus proche', 'Moins de trajet, une intervention plus rapide.'],
              [<Bulle key="i" />, 'Toujours joignable', 'Messagerie dans chaque demande et centre d\'appel 24h/24.'],
              [<Etoile key="i" />, 'Qualité suivie', 'Avis des clients et suspension en cas de plainte.'],
            ].map(([ico, titre, texte]) => (
              <div key={titre} className="s-pilier"><span className="s-ico">{ico}</span><h3>{titre}</h3><p>{texte}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section" id="questions">
        <div className="s-conteneur s-faq-grille">
          <div className="s-titre">
            <span className="s-surtitre">Questions fréquentes</span>
            <h2>Tout ce qu'il faut savoir</h2>
          </div>
          <div className="s-faq">
            {FAQ_CLIENTS.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}
          </div>
        </div>
      </section>
    </>
  );
}
