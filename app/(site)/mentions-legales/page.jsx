export const metadata = { title: 'Mentions légales — Yawilink' };

const A = ({ children }) => <span className="a-completer">{children}</span>;

export default function MentionsLegales() {
  return (
    <article className="legal">
      <h1>Mentions légales</h1>

      <h2>Éditeur du site</h2>
      <ul>
        <li>Raison sociale : <A>[NOM DE LA SOCIÉTÉ]</A></li>
        <li>Forme juridique : <A>[SARL, SA, SAS…]</A></li>
        <li>Siège social : <A>[ADRESSE]</A>, Conakry, République de Guinée</li>
        <li>RCCM : <A>[NUMÉRO RCCM]</A></li>
        <li>NIF : <A>[NUMÉRO NIF]</A></li>
        <li>Directeur de la publication : <A>[NOM]</A></li>
        <li>Contact : <A>[E-MAIL]</A> · <A>[TÉLÉPHONE]</A></li>
      </ul>

      <h2>Hébergement</h2>
      <ul>
        <li>Site : <A>[HÉBERGEUR DU SITE ET ADRESSE]</A></li>
        <li>Base de données : Supabase Inc., San Francisco, États-Unis</li>
        <li>Fonds de carte : © contributeurs OpenStreetMap</li>
      </ul>

      <h2>Propriété intellectuelle</h2>
      <p>Le nom Yawilink, le logo, la charte graphique et les contenus du site sont la propriété de l'éditeur. Toute reproduction sans autorisation est interdite. Les photos publiées par les prestataires restent leur propriété.</p>
    </article>
  );
}
