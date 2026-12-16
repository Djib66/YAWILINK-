// Affiche une information si elle est remplie (lib/societe.js), sinon une case jaune « à compléter »
export default function Champ({ valeur, aide }) {
  if (valeur) return <>{valeur}</>;
  return <span className="s-a-remplir" title="À compléter dans lib/societe.js">{aide}</span>;
}
