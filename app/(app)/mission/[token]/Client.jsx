'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { lienAppel, TELEPHONE_YAWILINK } from '@/lib/config';
import { gnf } from '@/lib/mission';
import DevisLecture from '@/components/DevisLecture';
import Retour from '@/components/Retour';
import { Phone, Printer } from 'lucide-react';

// Lien de secours du client (sans connexion) : devis à accepter, puis facture. Le suivi complet est dans /mes-demandes.
export default function MissionClient() {
  const token = useParametre('token');
  const [m, setM] = useState(undefined); // undefined = chargement, null = lien invalide
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function charger() {
    const { data, error } = await supabase.rpc('lire_mission', { p_token: token });
    setM(error ? null : data);
  }
  useEffect(() => { charger(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function repondre(accepte) {
    if (!accepte && !confirm('Refuser ce devis ? Le prestataire pourra vous en proposer un autre.')) return;
    setErreur('');
    setEnvoi(true);
    const { error } = await supabase.rpc('repondre_devis', { p_token: token, p_accepte: accepte });
    setEnvoi(false);
    if (error) setErreur(error.message); else charger();
  }

  if (m === undefined) return <p className="vide">Chargement…</p>;
  if (m === null) {
    return (
      <div className="pile" style={{ gap: 16, paddingTop: 24, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22 }}>Lien invalide ou pas encore prêt</h1>
        <p className="sous">Le devis n'a peut-être pas encore été envoyé. En cas de doute, appelez-nous.</p>
        <a href={lienAppel()} className="btn btn-vert"><Phone size={18} /> Appeler Yawilink</a>
      </div>
    );
  }

  const facture = m.etape === 'facturee';
  const date = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <>
      <Retour secours="/app" />
      <div className="pile" style={{ gap: 6 }}>
        <span className="surtitre">{facture ? 'Facture' : 'Devis'} · {m.metier}</span>
        <h1 style={{ fontSize: 24 }}>{facture ? `Facture ${m.facture_numero}` : 'Votre devis'}</h1>
        <p className="sous">Prestataire vérifié : <b>{m.prestataire}</b></p>
      </div>

      {/* ---------- Statut ---------- */}
      {m.etape === 'devis_envoye' && (
        <div className="info">Lisez le diagnostic et le devis ci-dessous, puis acceptez-le pour que le prestataire commence les travaux.</div>
      )}
      {m.etape === 'devis_accepte' && (
        <div className="info">Vous avez accepté ce devis le {date(m.devis_repondu_le)}. Le prestataire fait les travaux ; vous recevrez la facture à la fin.</div>
      )}
      {m.etape === 'devis_refuse' && (
        <div className="erreur">Vous avez refusé ce devis. Le prestataire peut vous en proposer un nouveau. Une question ? Appelez Yawilink au {TELEPHONE_YAWILINK}.</div>
      )}

      {facture && (
        <section className="carte facture-entete">
          <div className="entete"><span className="petit">N° de facture</span><b>{m.facture_numero}</b></div>
          <div className="entete"><span className="petit">Date</span><span>{date(m.facture_le)}</span></div>
          <div className="entete"><span className="petit">Prestataire</span><span>{m.prestataire}</span></div>
          {m.client_nom && <div className="entete"><span className="petit">Client</span><span>{m.client_nom}</span></div>}
          <div className="entete"><span className="petit">Service</span><span>{m.metier}</span></div>
        </section>
      )}

      {/* ---------- Diagnostic ---------- */}
      <section className="carte">
        <h2>Diagnostic du prestataire</h2>
        <p style={{ fontSize: 15 }}>{m.diagnostic}</p>
        <span className="petit">Votre demande : « {m.description} »</span>
      </section>

      <DevisLecture lignes={m.lignes} total={m.total} frais={m.frais} titre={facture ? 'Détail de la facture' : 'Détail du devis'} />

      {erreur && <div className="erreur">{erreur}</div>}

      {/* ---------- Réponse au devis ---------- */}
      {m.etape === 'devis_envoye' && (
        <div className="pile pas-imprimer">
          <button className="btn btn-vert" disabled={envoi} onClick={() => repondre(true)}>J'accepte le devis · {gnf(m.total)}</button>
          <button className="btn btn-rouge btn-petit" disabled={envoi} onClick={() => repondre(false)}>Refuser</button>
          <p className="petit" style={{ textAlign: 'center' }}>En acceptant, vous donnez votre accord pour ces travaux à ce prix.</p>
        </div>
      )}

      {/* ---------- Paiement ---------- */}
      {facture && (
        <section className="carte pas-imprimer">
          <h2>Paiement</h2>
          <p className="petit">Le paiement par Orange Money et MTN MoMo dans l'application arrive bientôt. Pour l'instant, réglez {gnf(m.total)} directement au prestataire.</p>
          <button className="btn btn-blanc btn-petit" onClick={() => window.print()}><Printer size={18} /> Imprimer / enregistrer en PDF</button>
        </section>
      )}

      <a href={lienAppel()} className="petit pas-imprimer" style={{ textAlign: 'center' }}>Un problème ? Appelez Yawilink 24h/24 : {TELEPHONE_YAWILINK}</a>
    </>
  );
}
