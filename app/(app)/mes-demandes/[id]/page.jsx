'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel, TELEPHONE_YAWILINK } from '@/lib/config';
import { gnf, SUIVI_CLIENT, rangEtape } from '@/lib/mission';
import { distanceKm, formaterDistance } from '@/lib/position';
import Carte, { Legende } from '@/components/Carte';
import Chat from '@/components/Chat';
import DevisLecture from '@/components/DevisLecture';
import FactureCarte from '@/components/FactureCarte';

// Suivi d'une demande par le client, en direct : étapes, carte, devis, facture, messages
export default function SuiviDemande() {
  const { id } = useParams();
  const [r, setR] = useState(undefined);
  const [evenements, setEvenements] = useState([]);
  const [presta, setPresta] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const etapeActuelle = useRef(null);

  async function charger() {
    const { data } = await supabase.from('requetes').select('*, devis_lignes(*)').eq('id', id).maybeSingle();
    if (!data) { setR(null); return; }
    data.devis_lignes = (data.devis_lignes || []).sort((a, b) => a.position - b.position);
    etapeActuelle.current = `${data.etape}/${data.statut}`;
    setR(data);
    const { data: ev } = await supabase.from('mission_evenements').select('etape, created_at').eq('requete_id', id).order('id');
    setEvenements(ev || []);
    if (data.prestataire_id && ['acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee'].includes(data.etape)) {
      const { data: p } = await supabase.from('prestataires').select('nom, photo_url, note_moyenne, nb_avis, nb_terminees').eq('id', data.prestataire_id).maybeSingle();
      setPresta(p);
    } else setPresta(null);
  }

  useEffect(() => {
    charger();
    // Étapes et position du prestataire en direct
    const canal = supabase.channel(`demande-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'requetes', filter: `id=eq.${id}` }, (p) => {
        if (`${p.new.etape}/${p.new.statut}` !== etapeActuelle.current) charger(); // nouvelle étape : tout relire
        else setR((x) => (x ? { ...x, presta_lat: p.new.presta_lat, presta_lng: p.new.presta_lng, presta_pos_le: p.new.presta_pos_le } : x)); // position
      })
      .subscribe();
    // Secours si le temps réel n'est pas activé : on relit toutes les 30 s
    const t = setInterval(charger, 30000);
    return () => { supabase.removeChannel(canal); clearInterval(t); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function repondre(accepte) {
    if (!accepte && !confirm('Refuser ce devis ? Le prestataire pourra vous en proposer un autre.')) return;
    setEnvoi(true); setErreur('');
    const { error } = await supabase.rpc('repondre_devis_client', { p_id: id, p_accepte: accepte });
    setEnvoi(false);
    if (error) setErreur(error.message); else charger();
  }

  if (r === undefined) return <p className="vide">Chargement…</p>;
  if (r === null) return <><Link href="/mes-demandes" className="retour">←</Link><p className="vide">Demande introuvable sur ce téléphone.</p></>;

  const m = trouverMetier(r.metier_slug);
  const rang = rangEtape(r.etape);
  const heure = (etapes) => {
    const e = [...evenements].reverse().find((x) => etapes.includes(x.etape));
    return e ? new Date(e.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  };
  const client = r.latitude != null ? { lat: r.latitude, lng: r.longitude } : null;
  const prestaPos = r.presta_lat != null ? { lat: r.presta_lat, lng: r.presta_lng } : null;
  const annulee = r.statut === 'annulee';

  return (
    <>
      <div className="ligne">
        <Link href="/mes-demandes" className="retour" aria-label="Retour">←</Link>
        <div className="pile" style={{ gap: 2 }}>
          <h1 style={{ fontSize: 22 }}>{m?.icone} {m?.nom}</h1>
          <span className="petit">« {r.description} »</span>
        </div>
      </div>

      {annulee && <div className="erreur">Cette demande a été annulée. Une question ? Appelez Yawilink au {TELEPHONE_YAWILINK}.</div>}

      {/* ---------- Le prestataire ---------- */}
      {presta && (
        <section className="carte ligne" style={{ flexDirection: 'row', alignItems: 'center' }}>
          {presta.photo_url ? <img src={presta.photo_url} alt="" className="avatar" style={{ width: 52, height: 52 }} /> : <div className="avatar" style={{ width: 52, height: 52, fontSize: 22 }}>{m?.icone}</div>}
          <div className="pile" style={{ gap: 2 }}>
            <b>{presta.nom}</b>
            <span className="badge">✔ Prestataire vérifié</span>
            <span className="petit">{presta.nb_avis ? `★ ${presta.note_moyenne} · ${presta.nb_avis} avis` : `${presta.nb_terminees || 0} intervention(s)`}</span>
          </div>
        </section>
      )}

      {/* ---------- En route : carte en direct ---------- */}
      {r.etape === 'en_route' && (
        <section className="carte">
          <h2>🚗 {presta?.nom || 'Le prestataire'} arrive</h2>
          {prestaPos && client && <p style={{ fontWeight: 600, color: 'var(--vert)' }}>À {formaterDistance(distanceKm(prestaPos, client)).replace('à ', '')} de vous</p>}
          <Carte hauteur={240} points={[...(client ? [{ ...client, type: 'client', titre: 'Vous' }] : []), ...(prestaPos ? [{ ...prestaPos, type: 'presta', titre: presta?.nom }] : [])]} />
          <Legende elements={[['client', 'Vous'], ['presta', 'Prestataire']]} />
          {r.presta_pos_le && <span className="petit">Position mise à jour à {new Date(r.presta_pos_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>}
        </section>
      )}

      {/* ---------- Devis à accepter ---------- */}
      {['devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux'].includes(r.etape) && r.diagnostic && (
        <section className="carte">
          <h2>Diagnostic du prestataire</h2>
          <p style={{ fontSize: 15 }}>{r.diagnostic}</p>
        </section>
      )}
      {r.etape === 'facturee' && <FactureCarte numero={r.facture_numero} le={r.facture_le} prestataire={presta?.nom} client={r.client_nom} service={m?.nom} total={r.montant_total} />}
      {['devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee'].includes(r.etape) && r.devis_lignes.length > 0 && (
        <DevisLecture lignes={r.devis_lignes} total={r.montant_total} titre={r.etape === 'facturee' ? 'Détail de la facture' : 'Devis'} />
      )}
      {erreur && <div className="erreur">{erreur}</div>}
      {r.etape === 'devis_envoye' && (
        <div className="pile">
          <button className="btn btn-vert" disabled={envoi} onClick={() => repondre(true)}>J'accepte le devis · {gnf(r.montant_total)}</button>
          <button className="btn btn-rouge btn-petit" disabled={envoi} onClick={() => repondre(false)}>Refuser</button>
          <p className="petit" style={{ textAlign: 'center' }}>Une question sur le devis ? Écrivez au prestataire ci-dessous.</p>
        </div>
      )}
      {r.etape === 'devis_refuse' && <div className="info">Vous avez refusé le devis. Le prestataire peut vous en proposer un nouveau.</div>}

      {/* ---------- Facture ---------- */}
      {r.etape === 'facturee' && (
        <>
          <section className="carte pas-imprimer">
            <h2>Paiement</h2>
            <p className="petit">Le paiement Orange Money et MTN MoMo dans l'application arrive bientôt. Pour l'instant, réglez {gnf(r.montant_total)} au prestataire.</p>
            <button className="btn btn-blanc btn-petit" onClick={() => window.print()}>🖨 Imprimer / enregistrer en PDF</button>
          </section>
        </>
      )}

      {/* ---------- Étapes ---------- */}
      {!annulee && (
        <section className="carte pas-imprimer">
          <h2>Suivi</h2>
          <ol className="suivi">
            {SUIVI_CLIENT.map((s, i) => {
              const atteint = rangEtape(s.etapes[0]) <= rang;
              const suivant = SUIVI_CLIENT[i + 1];
              const actuel = atteint && (!suivant || rangEtape(suivant.etapes[0]) > rang);
              return (
                <li key={s.id} className={actuel ? 'actuel' : atteint ? 'fait' : ''}>
                  <span className="suivi-point">{atteint && !actuel ? '✓' : ''}</span>
                  <span className="suivi-nom">{s.nom}</span>
                  {atteint && <span className="petit">{heure(s.etapes)}</span>}
                </li>
              );
            })}
          </ol>
          {rang <= 1 && <p className="petit">Notre équipe cherche le prestataire le plus proche. Vous recevrez une notification ici.</p>}
        </section>
      )}

      <div className="pas-imprimer" style={{ display: 'contents' }}>
        <Chat requeteId={r.id} monRole="client" titre={presta ? `Messages avec ${presta.nom}` : 'Messages avec Yawilink'} vide="Une précision, une question ? Écrivez ici." />
        <a href={lienAppel()} className="petit" style={{ textAlign: 'center' }}>Besoin d'aide ? Appelez Yawilink 24h/24 : {TELEPHONE_YAWILINK}</a>
      </div>
    </>
  );
}
