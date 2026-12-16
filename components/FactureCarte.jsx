import { gnf } from '@/lib/mission';
import { Receipt } from 'lucide-react';

const date = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

// En-tête de facture (espace client et lien /mission/[jeton])
export default function FactureCarte({ numero, le, prestataire, client, service, total }) {
  return (
    <section className="carte facture-entete">
      <h2 className="titre-icone"><Receipt size={19} /> Facture {numero}</h2>
      <div className="entete"><span className="petit">Date</span><span>{date(le)}</span></div>
      <div className="entete"><span className="petit">Prestataire</span><span>{prestataire}</span></div>
      {client && <div className="entete"><span className="petit">Client</span><span>{client}</span></div>}
      <div className="entete"><span className="petit">Service</span><span>{service}</span></div>
      <div className="entete"><span className="petit">Montant</span><b>{gnf(total)}</b></div>
    </section>
  );
}
