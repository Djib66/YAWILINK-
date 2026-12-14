import { gnf, CATEGORIES_LIGNE } from '@/lib/mission';

// Devis ou facture en lecture seule (espace pro et page client)
export default function DevisLecture({ lignes, total, titre }) {
  return (
    <section className="carte">
      <h2>{titre}</h2>
      <table className="tableau-devis">
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i}>
              <td>{l.libelle}<br /><span className="petit">{CATEGORIES_LIGNE[l.categorie] !== l.libelle ? `${CATEGORIES_LIGNE[l.categorie]} · ` : ''}{Number(l.quantite)} × {gnf(l.prix_unitaire)}</span></td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{gnf(Number(l.quantite) * Number(l.prix_unitaire))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="total-devis"><span>Total</span><b>{gnf(total)}</b></div>
    </section>
  );
}
