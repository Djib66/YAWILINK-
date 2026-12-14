export const metadata = { title: 'Conditions d\'utilisation — Yawilink' };

const A = ({ children }) => <span className="a-completer">{children}</span>;

export default function Conditions() {
  return (
    <article className="legal">
      <h1>Conditions générales d'utilisation</h1>
      <p className="maj">Dernière mise à jour : <A>[DATE]</A></p>

      <h2>1. Objet</h2>
      <p>Yawilink est une plateforme de mise en relation entre des particuliers ou entreprises (« clients ») et des professionnels indépendants (« prestataires ») de la mécanique, de l'électricité, de la plomberie et de la climatisation, à Conakry. Yawilink est éditée par <A>[NOM DE LA SOCIÉTÉ]</A>. Utiliser Yawilink vaut acceptation des présentes conditions.</p>

      <h2>2. Rôle de Yawilink</h2>
      <p>Yawilink met en relation clients et prestataires. Yawilink n'est pas partie au contrat conclu entre le client et le prestataire : le prix, le délai et la qualité de l'intervention relèvent de leur accord direct. Yawilink n'est ni l'employeur ni le mandataire des prestataires.</p>

      <h2>3. Utilisation par les clients</h2>
      <ul>
        <li>La recherche et la mise en relation sont gratuites et ne demandent pas de compte.</li>
        <li>Le client fournit un numéro de téléphone exact et décrit son besoin de bonne foi.</li>
        <li>Les demandes abusives, répétées ou malveillantes peuvent être bloquées.</li>
        <li>Les avis doivent refléter une expérience réelle, sans insulte ni propos discriminatoire.</li>
      </ul>

      <h2>4. Inscription et obligations des prestataires</h2>
      <ul>
        <li>Le prestataire fournit des informations exactes : identité, métier, zones, photos de ses propres travaux, position de son atelier.</li>
        <li>Le profil n'est visible qu'après validation par l'équipe Yawilink, qui peut refuser un dossier sans avoir à se justifier.</li>
        <li>Le prestataire exerce sous sa seule responsabilité, respecte la réglementation applicable à son métier et dispose des compétences annoncées.</li>
        <li>Il répond aux demandes dans un délai raisonnable et respecte les prix convenus avec le client.</li>
        <li>Il n'utilise les numéros des clients que pour traiter leur demande.</li>
        <li>Le suivi en direct n'est activé que par le prestataire, pour une demande en cours.</li>
      </ul>

      <h2>5. Tarifs</h2>
      <p>L'inscription des prestataires est gratuite pendant la phase de lancement. Yawilink se réserve le droit d'introduire des offres payantes (abonnement, mise en avant ou commission) en informant les prestataires au moins <A>[DÉLAI, ex. 30 jours]</A> à l'avance.</p>

      <h2>6. Avis et signalements</h2>
      <p>Seul un client dont la demande a été marquée comme terminée peut laisser un avis, une seule fois, via un lien unique. Yawilink peut retirer un avis contraire aux présentes conditions. Tout client peut signaler un problème ; Yawilink peut alors suspendre le prestataire concerné.</p>

      <h2>7. Suspension et suppression</h2>
      <p>Yawilink peut suspendre ou supprimer un compte en cas de fausse information, de plaintes répétées, de comportement dangereux ou frauduleux, ou de non-respect des présentes conditions.</p>

      <h2>8. Responsabilité</h2>
      <p>Yawilink vérifie l'identité et des exemples de travaux des prestataires, mais ne garantit pas le résultat des interventions. Les distances affichées sont calculées à vol d'oiseau et sont indicatives. Yawilink ne peut être tenue responsable des dommages résultant d'une intervention, d'un retard ou d'un désaccord entre client et prestataire, sauf faute prouvée de sa part.</p>

      <h2>9. Données personnelles</h2>
      <p>Le traitement des données est décrit dans la <a href="/confidentialite">politique de confidentialité</a>.</p>

      <h2>10. Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit guinéen. En cas de litige, une solution amiable sera recherchée avant toute action devant les juridictions compétentes de Conakry.</p>

      <h2>11. Contact</h2>
      <p><A>[E-MAIL DE CONTACT]</A> · WhatsApp <A>[NUMÉRO]</A></p>
    </article>
  );
}
