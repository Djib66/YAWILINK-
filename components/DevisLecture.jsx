import { gnf, CATEGORIES_LIGNE } from '@/lib/mission';

// Devis ou facture en lecture seule (espace pro, espace client, back-office). frais : frais Yawilink ajoutés par l'équipe
export default function DevisLecture({ lignes, total, titre, frais = 0, sousTotal = null }) {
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
          {Number(frais) > 0 && (
            <tr className="ligne-frais">
              <td>Frais de service Yawilink<br /><span className="petit">Mise en relation, suivi et garantie</span></td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{gnf(frais)}</td>
            </tr>
          )}
        </tbody>
      </table>
      {sousTotal != null && <div className="entete petit"><span>Total du prestataire</span><span>{gnf(sousTotal)}</span></div>}
      <div className="total-devis"><span>Total</span><b>{gnf(total)}</b></div>
    </section>
  );
}
