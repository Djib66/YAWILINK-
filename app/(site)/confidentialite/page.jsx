import Link from 'next/link';
import { SOCIETE, DONNEES } from '@/lib/societe';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import Champ from '@/components/site/Champ';

export const metadata = {
  title: 'Politique de confidentialité — Yawilink',
  description: 'Quelles informations Yawilink utilise, pourquoi, qui les voit, et comment les faire supprimer.',
};

const SOMMAIRE = [
  ['resume', "L'essentiel en 5 points"],
  ['responsable', 'Qui est responsable'],
  ['collecte', 'Ce que nous utilisons'],
  ['pourquoi', 'Pourquoi nous les utilisons'],
  ['qui', 'Qui voit vos informations'],
  ['position', 'Votre position'],
  ['duree', 'Combien de temps nous les gardons'],
  ['droits', 'Vos droits'],
  ['securite', 'Sécurité'],
  ['changements', 'Changements'],
];

export default function Confidentialite() {
  const vides = Object.values(DONNEES).filter((v) => !v).length;
  const titre = (id, n) => <h2 id={id}>{n}. {SOMMAIRE[n - 1][1]}</h2>;

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Informations légales</span>
          <h1>Politique de confidentialité</h1>
          <p>Vos informations servent à régler votre problème, rien d'autre. Voici, simplement, ce que nous en faisons.</p>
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

        {titre('resume', 1)}
        <ul className="s-legal-liste">
          <li>Nous demandons seulement ce qu'il faut pour vous envoyer un artisan : votre numéro, votre problème et l'endroit où venir.</li>
          <li>Votre numéro et votre position ne sont donnés qu'à l'artisan envoyé pour votre demande.</li>
          <li>Votre position n'est utilisée que si vous l'acceptez sur votre téléphone.</li>
          <li>Nous ne vendons jamais vos informations et nous ne faisons pas de publicité avec.</li>
          <li>Vous pouvez demander à tout moment à voir, corriger ou supprimer vos informations.</li>
        </ul>

        {titre('responsable', 2)}
        <p>
          Vos informations sont gérées par <Champ valeur={SOCIETE.raisonSociale} aide="Nom de la société" />,{' '}
          <Champ valeur={SOCIETE.adresse} aide="adresse du siège" />, Conakry, République de Guinée. Pour toute
          question : <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a> ou <Champ valeur={SOCIETE.email} aide="e-mail officiel" />.
          Plus de détails dans les <Link href="/mentions-legales">mentions légales</Link>.
        </p>

        {titre('collecte', 3)}
        <p><b>Si vous êtes client</b> (pas besoin de compte) :</p>
        <ul className="s-legal-liste">
          <li>votre numéro de téléphone, pour vous rappeler et vous tenir au courant ;</li>
          <li>la description de votre problème et les photos que vous envoyez ;</li>
          <li>l'endroit où l'artisan doit venir : votre position si vous l'autorisez, ou l'adresse et le repère que vous donnez ;</li>
          <li>le suivi de la mission : messages, prix proposé, votre accord, facture, avis et réclamations ;</li>
          <li>vos appels au centre Yawilink. Enregistrement des appels : <Champ valeur={DONNEES.appelsEnregistres} aide="oui / non, et durée" />.</li>
        </ul>
        <p>
          Pour retrouver vos demandes sans créer de compte, l'application garde une petite clé de session sur votre
          téléphone. Il n'y a pas de cookies publicitaires.
        </p>
        <p><b>Si vous êtes prestataire</b> (avec un compte) :</p>
        <ul className="s-legal-liste">
          <li>nom ou nom de l'atelier, téléphone, e-mail et mot de passe (jamais stocké en clair) ;</li>
          <li>métier, communes où vous travaillez, position de votre atelier ;</li>
          <li>photo de profil, photos de vos travaux, photos de diagnostic ;</li>
          <li>pièce d'identité, uniquement pour la vérification ;</li>
          <li>votre position pendant une mission, seulement entre « J'ai bougé » et votre arrivée chez le client.</li>
        </ul>

        {titre('pourquoi', 4)}
        <ul className="s-legal-liste">
          <li>Trouver et envoyer l'artisan vérifié le plus proche de vous.</li>
          <li>Vous permettre de suivre la mission du début à la fin : départ, arrivée, prix, travaux, facture.</li>
          <li>Vérifier le prix proposé et ajouter les frais Yawilink de façon visible.</li>
          <li>Vérifier l'identité et le sérieux des prestataires.</li>
          <li>Traiter les réclamations et publier des avis fiables.</li>
          <li>Protéger le service contre les fausses demandes et la fraude.</li>
        </ul>

        {titre('qui', 5)}
        <ul className="s-legal-liste">
          <li><b>L'artisan envoyé pour votre demande</b> : votre numéro, votre problème, vos photos et l'endroit où venir. Il ne voit rien de vos autres demandes.</li>
          <li><b>L'équipe Yawilink</b> : toutes les informations des missions, pour les suivre et vous aider. Les pièces d'identité des prestataires ne sont jamais publiées.</li>
          <li><b>Le public</b> : seulement le profil des prestataires validés (nom, métier, zones, photos de travaux, note). Jamais le nom ni le numéro des clients.</li>
          <li><b>Nos fournisseurs techniques</b> : l'hébergement du site, la base de données (Supabase) et les cartes (OpenStreetMap). Ils ne peuvent pas utiliser vos informations pour eux-mêmes. Certains serveurs peuvent se trouver hors de Guinée.</li>
          <li><b>Les autorités</b>, uniquement si la loi l'exige.</li>
        </ul>

        {titre('position', 6)}
        <p>
          Votre téléphone vous demande toujours l'autorisation avant de donner votre position. Vous pouvez refuser et
          indiquer votre quartier et un repère à la place, ou retirer l'autorisation à tout moment dans les réglages de
          votre téléphone. La position du prestataire n'est partagée que pendant son trajet vers vous ; à son arrivée,
          le suivi s'arrête.
        </p>

        {titre('duree', 7)}
        <ul className="s-legal-liste">
          <li>Demandes, messages, prix et factures : <Champ valeur={DONNEES.dureeDemandes} aide="durée" />.</li>
          <li>Photos du problème et du diagnostic : <Champ valeur={DONNEES.dureePhotos} aide="durée" />.</li>
          <li>Position pendant le trajet : seule la dernière position est gardée, le suivi s'arrête à l'arrivée.</li>
          <li>Compte prestataire : tant qu'il est actif, puis <Champ valeur={DONNEES.dureeCompte} aide="durée après suppression" />.</li>
          <li>Pièce d'identité : <Champ valeur={DONNEES.dureeIdentite} aide="durée" />.</li>
        </ul>

        {titre('droits', 8)}
        <p>
          Vous pouvez demander à voir vos informations, les corriger, les supprimer ou refuser une utilisation.
          Appelez le <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a> ou écrivez à{' '}
          <Champ valeur={SOCIETE.email} aide="e-mail officiel" />. Nous vérifions que c'est bien vous, puis nous répondons
          sous <Champ valeur={DONNEES.delaiReponse} aide="délai de réponse" />. Certaines informations (par exemple les
          factures) peuvent devoir être gardées plus longtemps quand la loi l'impose.
        </p>
        <p>
          Texte applicable : <Champ valeur={SOCIETE.texteLoiDonnees} aide="loi guinéenne sur les données personnelles (à confirmer par un juriste)" />.
          Vous pouvez aussi vous adresser à : <Champ valeur={SOCIETE.autoriteDonnees} aide="autorité compétente (à confirmer)" />.
        </p>

        {titre('securite', 9)}
        <p>
          Les échanges avec Yawilink sont chiffrés (HTTPS). Les mots de passe ne sont jamais stockés en clair. Dans notre
          base de données, des règles strictes font que chacun ne voit que ce qui le concerne : un client ses demandes,
          un prestataire ses missions. Les photos sont stockées dans un espace privé et ne s'ouvrent qu'avec un lien
          temporaire.
        </p>

        {titre('changements', 10)}
        <p>
          Si cette politique change, nous mettons la date à jour ci-dessous et nous vous prévenons dans l'application
          quand le changement est important.
        </p>

        <p className="s-legal-maj">
          Dernière mise à jour : <Champ valeur={DONNEES.dateMiseAJour} aide="date" />
        </p>
      </section>
    </>
  );
}
