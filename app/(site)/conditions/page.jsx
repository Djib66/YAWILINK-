import Link from 'next/link';
import { METIERS } from '@/lib/metiers';
import { SOCIETE, REGLES } from '@/lib/societe';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import Champ from '@/components/site/Champ';

export const metadata = {
  title: "Conditions d'utilisation — Yawilink",
  description: "Les règles de Yawilink pour les clients et les artisans : demande, prix, paiement, réclamations.",
};

// Sommaire de la page (ancres)
const SOMMAIRE = [
  ['objet', 'Ce qu\'est Yawilink'],
  ['client', 'Pour les clients'],
  ['deroulement', 'Comment se passe une mission'],
  ['prix', 'Prix, frais et paiement'],
  ['annulation', 'Annulation'],
  ['reclamation', 'Problème ou réclamation'],
  ['prestataire', 'Pour les prestataires'],
  ['avis', 'Avis et comportement'],
  ['responsabilite', 'Responsabilités'],
  ['fin', 'Données, changements et droit applicable'],
];

export default function Conditions() {
  const vides = Object.values(REGLES).filter((v) => !v).length;
  const titre = (id, n) => <h2 id={id}>{n}. {SOMMAIRE[n - 1][1]}</h2>;

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Informations légales</span>
          <h1>Conditions d'utilisation</h1>
          <p>Les règles simples qui protègent les clients, les artisans et Yawilink. En utilisant Yawilink, vous les acceptez.</p>
        </div>
      </section>

      <section className="s-conteneur s-legal">
        {vides > 0 && (
          <p className="s-legal-note">
            Page en cours de finalisation : les cases jaunes seront remplies avec les règles définitives de Yawilink.
          </p>
        )}

        <nav className="s-legal-sommaire" aria-label="Sommaire">
          <b>Sommaire</b>
          <ol>
            {SOMMAIRE.map(([id, nom]) => <li key={id}><a href={`#${id}`}>{nom}</a></li>)}
          </ol>
        </nav>

        {titre('objet', 1)}
        <p>
          Yawilink est un service qui met en relation des clients avec des artisans et prestataires indépendants
          vérifiés, à Conakry : mécanique, électricité, plomberie, climatisation, soudure, coiffure, ménage, cuisine,
          photographie et d'autres métiers ({METIERS.length} au total). Yawilink est édité par{' '}
          <Champ valeur={SOCIETE.raisonSociale} aide="Nom de la société" /> (voir les{' '}
          <Link href="/mentions-legales">mentions légales</Link>).
        </p>
        <p>
          Les travaux sont réalisés par le prestataire, qui travaille à son compte : il n'est pas salarié de Yawilink.
          Yawilink choisit le prestataire, suit la mission du début à la fin, vérifie le prix avant qu'il vous soit
          envoyé et intervient en cas de problème.
        </p>

        {titre('client', 2)}
        <ul className="s-legal-liste">
          <li>Faire une demande est gratuit et ne demande pas de compte : vous appelez le {' '}
            <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a> ou vous faites la demande dans l'application.</li>
          <li>Vous donnez un numéro de téléphone qui marche et vous décrivez votre problème honnêtement.</li>
          <li>Vous indiquez l'endroit exact où l'artisan doit venir (maison, bureau ou bord de la route).</li>
          <li>Les fausses demandes, répétées ou malveillantes, peuvent être bloquées.</li>
        </ul>

        {titre('deroulement', 3)}
        <ol className="s-legal-liste">
          <li><b>Demande</b> : vous appelez ou vous décrivez le problème, avec une photo si possible.</li>
          <li><b>Choix de l'artisan</b> : Yawilink envoie l'artisan vérifié le plus proche et disponible.</li>
          <li><b>Déplacement</b> : vous êtes prévenu quand il part, vous le suivez, puis vous confirmez son arrivée dans l'application.</li>
          <li><b>Diagnostic et prix</b> : sur place, l'artisan trouve la panne et propose un prix détaillé. Yawilink le vérifie, ajoute ses frais de façon visible et vous l'envoie.</li>
          <li><b>Votre accord</b> : aucun travail ne commence sans votre accord dans l'application. Vous pouvez refuser.</li>
          <li><b>Travaux et paiement</b> : le travail est fait, vous payez à la fin, et la facture arrive dans l'application.</li>
          <li><b>Avis</b> : vous pouvez noter l'artisan pour aider les autres clients.</li>
        </ol>

        {titre('prix', 4)}
        <ul className="s-legal-liste">
          <li>Le prix des travaux est proposé par l'artisan après le diagnostic, en francs guinéens, ligne par ligne (pièces, main-d'œuvre, déplacement).</li>
          <li>Les frais de service Yawilink sont affichés à part, jamais cachés : <Champ valeur={REGLES.fraisYawilink} aide="mode de calcul des frais Yawilink" />.</li>
          <li>Si vous refusez le prix proposé : <Champ valeur={REGLES.fraisDeplacement} aide="ce que le client paie (ou non) s'il refuse" />.</li>
          <li>Le prix accepté ne peut pas être augmenté sans un nouveau prix, vérifié par Yawilink et accepté par vous dans l'application.</li>
          <li>Pour l'instant, vous payez l'artisan directement à la fin des travaux. Le paiement par Orange Money et MTN MoMo dans l'application arrive bientôt.</li>
        </ul>

        {titre('annulation', 5)}
        <p>
          Vous pouvez annuler gratuitement <Champ valeur={REGLES.delaiAnnulation} aide="jusqu'à quand l'annulation est gratuite" />.
          Pour annuler, appelez-nous ou utilisez votre demande dans l'application. Un prestataire qui annule une mission
          acceptée sans raison sérieuse peut être suspendu.
        </p>

        {titre('reclamation', 6)}
        <p>
          Un souci pendant ou après la mission ? Appelez le <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a> ou écrivez
          dans la messagerie de votre demande, au plus tard <Champ valeur={REGLES.delaiReclamation} aide="délai pour réclamer" />.
          Notre équipe écoute les deux parties, regarde les photos et l'historique de la mission, puis propose une solution :{' '}
          <Champ valeur={REGLES.garantie} aide="ce que Yawilink fait si le travail est mal fait" />.
          Tout est expliqué sur la page <Link href="/garantie">Garantie et réclamations</Link>.
        </p>

        {titre('prestataire', 7)}
        <ul className="s-legal-liste">
          <li>Le prestataire crée un compte et donne des informations exactes : identité, métier, zones de travail, photos de ses propres travaux.</li>
          <li>Son profil n'est actif qu'après vérification par l'équipe Yawilink, qui peut refuser un dossier.</li>
          <li>Il travaille à son compte, sous sa responsabilité, avec les compétences qu'il annonce.</li>
          <li>Il prévient quand il part et quand il arrive, fait le diagnostic, envoie son prix par l'application et respecte le prix accepté.</li>
          <li>Il n'utilise le numéro et la position du client que pour la mission en cours.</li>
          <li>Ce qu'il paie à Yawilink : <Champ valeur={REGLES.commissionPrestataire} aide="commission ou abonnement du prestataire" />.</li>
          <li>Quand le paiement passera par l'application, il recevra son argent <Champ valeur={REGLES.delaiPaiementPrestataire} aide="délai de versement" />.</li>
        </ul>

        {titre('avis', 8)}
        <p>
          Seul un client dont la mission est terminée peut laisser un avis, une seule fois. Les avis doivent raconter une
          vraie expérience, sans insulte ni propos discriminatoire ; Yawilink peut retirer un avis qui ne respecte pas ces
          règles. Les menaces, la violence, la fraude ou les fausses informations entraînent la suspension ou la
          suppression du compte, côté client comme côté prestataire.
        </p>

        {titre('responsabilite', 9)}
        <p>
          Yawilink vérifie l'identité et le travail des prestataires et suit chaque mission, mais le prestataire reste
          responsable des travaux qu'il réalise. Yawilink n'est pas responsable d'un dommage causé par un prestataire, sauf
          faute de sa part ; dans tous les cas, notre équipe vous aide à trouver une solution. Les temps d'arrivée et les
          distances affichés sont des estimations.
        </p>

        {titre('fin', 10)}
        <p>
          Vos informations sont traitées comme expliqué dans notre <Link href="/confidentialite">politique de
          confidentialité</Link>. Si ces conditions changent, nous vous prévenons{' '}
          <Champ valeur={REGLES.preavisChangement} aide="délai de préavis" /> à l'avance. Ces conditions sont soumises au
          droit guinéen ; en cas de désaccord, nous cherchons d'abord une solution à l'amiable, puis les tribunaux
          compétents de Conakry peuvent être saisis.
        </p>

        <p className="s-legal-maj">
          Dernière mise à jour : <Champ valeur={REGLES.dateMiseAJour} aide="date" />
        </p>
      </section>
    </>
  );
}
