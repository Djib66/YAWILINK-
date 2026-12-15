export const metadata = { title: 'Politique de confidentialité — Yawilink' };

const A = ({ children }) => <span className="a-completer">{children}</span>;

export default function Confidentialite() {
  return (
    <article className="legal">
      <h1>Politique de confidentialité</h1>
      <p className="maj">Dernière mise à jour : <A>[DATE]</A></p>
      <p>Yawilink met en relation des particuliers avec des prestataires de services (mécanique, électricité, plomberie, climatisation) à Conakry. Cette page explique quelles données nous collectons, pourquoi, et quels sont vos droits.</p>

      <h2>1. Responsable du traitement</h2>
      <p>Les données sont traitées par <A>[NOM DE LA SOCIÉTÉ]</A>, <A>[FORME JURIDIQUE]</A>, dont le siège est situé <A>[ADRESSE]</A>, Conakry, République de Guinée. Contact : <A>[E-MAIL DE CONTACT]</A>.</p>

      <h2>2. Données collectées</h2>
      <p><b>Clients (sans compte)</b></p>
      <ul>
        <li>Numéro de téléphone, pour que l'équipe Yawilink ou le prestataire puisse vous joindre au sujet de votre demande.</li>
        <li>Description de votre besoin.</li>
        <li>Votre position, uniquement si vous l'autorisez, pour afficher les prestataires les plus proches et permettre le suivi de l'arrivée du prestataire.</li>
        <li>Votre note et votre commentaire si vous laissez un avis, et le contenu de vos signalements.</li>
      </ul>
      <p><b>Prestataires (avec compte)</b></p>
      <ul>
        <li>Nom ou nom de l'atelier, adresse e-mail, mot de passe (chiffré), numéro de téléphone.</li>
        <li>Métier, communes d'intervention, position et repère de l'atelier.</li>
        <li>Photo de profil, photos des travaux.</li>
        <li>Pièce d'identité, uniquement pour la vérification.</li>
        <li>Position en temps réel, uniquement lorsque le prestataire active le suivi en direct pour une demande.</li>
      </ul>

      <h2>3. Pourquoi nous utilisons ces données</h2>
      <ul>
        <li>Mettre en relation clients et prestataires.</li>
        <li>Vérifier l'identité et le sérieux des prestataires.</li>
        <li>Calculer les distances et afficher la carte.</li>
        <li>Permettre le suivi en direct de l'arrivée du prestataire.</li>
        <li>Publier des avis fiables et traiter les signalements.</li>
        <li>Assurer la sécurité de la plateforme et lutter contre les abus.</li>
      </ul>

      <h2>4. Qui voit vos données</h2>
      <ul>
        <li><b>Le prestataire contacté</b> voit votre numéro, votre besoin et, si vous l'avez autorisée, la distance qui vous sépare de son atelier.</li>
        <li><b>Le public</b> voit les profils des prestataires validés : nom, métier, zones, position de l'atelier, photos de travaux, note et avis (sans le nom ni le numéro du client).</li>
        <li><b>L'équipe Yawilink</b> accède aux dossiers et aux pièces d'identité pour la vérification. Les pièces d'identité ne sont jamais publiées.</li>
        <li><b>Nos prestataires techniques</b> : hébergement de la base de données (Supabase), hébergement du site, fonds de carte (OpenStreetMap). Vos échanges avec le prestataire (messages, devis, facture) restent dans l'application.</li>
      </ul>
      <p>Nous ne vendons jamais vos données.</p>

      <h2>5. Durée de conservation</h2>
      <ul>
        <li>Demandes et numéros des clients : <A>[DURÉE, ex. 24 mois]</A> après la demande.</li>
        <li>Position en temps réel : désactivée à la fin de l'intervention, seule la dernière position est conservée.</li>
        <li>Compte prestataire : tant que le compte est actif, puis <A>[DURÉE]</A> après sa suppression.</li>
        <li>Pièces d'identité : jusqu'à la fin de la relation avec le prestataire.</li>
      </ul>

      <h2>6. Vos droits</h2>
      <p>Conformément à la législation guinéenne relative à la protection des données à caractère personnel, vous pouvez demander l'accès à vos données, leur correction ou leur suppression, et vous opposer à leur utilisation. Écrivez-nous à <A>[E-MAIL DE CONTACT]</A> ou sur WhatsApp au <A>[NUMÉRO]</A>. Nous répondons sous 30 jours.</p>

      <h2>7. Localisation</h2>
      <p>La localisation n'est jamais activée sans votre accord : votre téléphone vous demande l'autorisation. Vous pouvez la refuser et choisir votre commune à la place, ou la retirer à tout moment dans les réglages de votre navigateur.</p>

      <h2>8. Sécurité</h2>
      <p>Les échanges sont chiffrés (HTTPS), les mots de passe ne sont jamais stockés en clair et l'accès aux données est limité par des règles strictes dans notre base de données.</p>

      <h2>9. Modifications</h2>
      <p>Nous pouvons mettre à jour cette politique. La date en haut de la page indique la dernière version.</p>
    </article>
  );
}
