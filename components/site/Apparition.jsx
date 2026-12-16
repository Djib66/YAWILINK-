// Simple bloc de mise en page (l'ancienne animation d'apparition a été retirée : site plus sobre).
// Le composant est gardé pour ne pas toucher aux pages qui l'utilisent ; « delai » est ignoré.
export default function Apparition({ children, delai, as: Balise = 'div', className = '', ...rest }) {
  return <Balise className={className || undefined} {...rest}>{children}</Balise>;
}
