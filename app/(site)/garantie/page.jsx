import Link from 'next/link';
import { REGLES } from '@/lib/societe';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { Bouclier, Coche, Telephone, Bulle } from '@/components/Icones';
import { Casque, Document } from '@/components/site/Icones';
import Champ from '@/components/site/Champ';

export const metadata = {
  title: 'Garantie et réclamations — Yawilink',
  description: "Ce que Yawilink vous garantit, et comment réclamer si un travail est mal fait. Une équipe vous répond jour et nuit.",
};

// Nos engagements : ce qui est garanti à chaque mission
const PROMESSES = [
  [<Bouclier key="i" taille={24} />, 'Un artisan vérifié', "Pièce d'identité et travaux contrôlés par notre équipe avant sa première mission."],
  [<Document key="i" taille={24} />, 'Le prix avant les travaux', "Rien ne commence sans votre accord dans l'application. Le prix accepté ne peut pas augmenter sans un nouvel accord de votre part."],
  [<Coche key="i" taille={24} />, 'Des frais jamais cachés', 'Les frais Yawilink sont affichés à part, sur le prix et sur la facture.'],
  [<Casque key="i" taille={24} />, 'Une équipe qui suit tout', "Chaque mission est suivie en direct. Un souci ? On intervient, de jour comme de nuit."],
];

// Les étapes d'une réclamation
const ETAPES = [
  ['Prévenez-nous', <>Appelez le <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a> ou écrivez dans la messagerie de votre demande. Vous avez <Champ valeur={REGLES.delaiReclamation} aide="délai pour réclamer" /> après la fin des travaux.</>],
  ['On vous répond', <>Un conseiller vous répond <Champ valeur={REGLES.delaiPremiereReponse} aide="délai de première réponse" />. Expliquez ce qui ne va pas ; envoyez une photo si vous pouvez.</>],
  ['On vérifie', <>Nous écoutons l'artisan aussi, et nous regardons l'historique de la mission : heures, photos, prix accepté, messages. Tout est enregistré dans l'application.</>],
  ['On règle le problème', <>Une solution vous est proposée <Champ valeur={REGLES.delaiSolution} aide="délai pour proposer une solution" /> : <Champ valeur={REGLES.garantie} aide="ce que fait Yawilink si le travail est mal fait" />.</>],
];

export default function Garantie() {
  const vides = ['delaiReclamation', 'delaiPremiereReponse', 'delaiSolution', 'garantie', 'remboursement'].filter((k) => !REGLES[k]).length;

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Garantie et réclamations</span>
          <h1>Un problème après les travaux&nbsp;? On ne vous laisse pas seul.</h1>
          <p>Yawilink suit chaque mission du début à la fin. Si quelque chose ne va pas, appelez-nous : on écoute, on vérifie, on règle.</p>
          <div className="s-boutons" style={{ marginTop: 28 }}>
            <a href={lienAppel()} className="s-btn s-btn-vert"><Telephone taille={18} /> Signaler un problème</a>
            <Link href="/mes-demandes" className="s-btn s-btn-blanc"><Bulle taille={18} /> Écrire dans ma demande</Link>
          </div>
        </div>
      </section>

      <section className="s-conteneur s-legal" style={{ paddingBottom: 0 }}>
        {vides > 0 && (
          <p className="s-legal-note">
            Page en cours de finalisation : les cases jaunes seront remplies avec les règles définitives de Yawilink.
          </p>
        )}
      </section>

      <section className="s-section-serree" style={{ paddingTop: 16 }}>
        <div className="s-conteneur">
          <h2 className="s-garantie-titre">Ce que nous vous garantissons</h2>
          <div className="s-confiance">
            {PROMESSES.map(([ico, titre, texte]) => (
              <div key={titre} className="s-pilier">
                <span className="s-ico">{ico}</span>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section-serree">
        <div className="s-conteneur">
          <h2 className="s-garantie-titre">Comment réclamer, en 4 étapes</h2>
          <ol className="s-reclamation">
            {ETAPES.map(([titre, texte], i) => (
              <li key={titre}>
                <span className="s-reclamation-num">{i + 1}</span>
                <div><h3>{titre}</h3><p>{texte}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="s-conteneur s-legal">
        <h2>Ce qui est couvert</h2>
        <ul className="s-legal-liste">
          <li>Un travail mal fait ou pas terminé par rapport au prix que vous avez accepté.</li>
          <li>Un prix demandé plus élevé que celui accepté dans l'application.</li>
          <li>Un artisan qui ne vient pas, arrive très en retard sans prévenir, ou se comporte mal.</li>
          <li>Un dégât causé pendant l'intervention : nous vous aidons à trouver un accord avec l'artisan.</li>
        </ul>

        <h2>Ce qui n'est pas couvert</h2>
        <ul className="s-legal-liste">
          <li>Un travail fait en dehors de Yawilink, ou un prix arrangé directement avec l'artisan sans passer par l'application.</li>
          <li>Une nouvelle panne sans lien avec le travail réalisé.</li>
          <li>Une réclamation faite après <Champ valeur={REGLES.delaiReclamation} aide="délai pour réclamer" />.</li>
        </ul>

        <h2>Remboursement</h2>
        <p><Champ valeur={REGLES.remboursement} aide="quand et comment le client est remboursé" /></p>

        <h2>Et pour l'artisan ?</h2>
        <p>
          Une réclamation n'est pas une condamnation : l'artisan est toujours écouté. S'il a bien travaillé, il est
          protégé. Mais un artisan qui reçoit des plaintes sérieuses et répétées est suspendu, puis retiré de Yawilink.
          C'est ce qui permet de garder, pour tout le monde, des artisans de confiance.
        </p>

        <h2>Le conseil le plus important</h2>
        <p>
          Passez toujours par Yawilink : faites accepter le prix dans l'application et ne payez pas plus que ce prix.
          C'est ce qui nous permet de vous défendre en cas de problème. Les règles complètes sont dans nos{' '}
          <Link href="/conditions">conditions d'utilisation</Link>.
        </p>
      </section>
    </>
  );
}
