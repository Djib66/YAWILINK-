'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase, lienWhatsApp } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { ETAPES, SUIVI, BULLES, gnf, rangEtape, fraisParDefaut } from '@/lib/mission';
import Carte, { Legende } from '@/components/Carte';
import Chat from '@/components/Chat';
import DevisLecture from '@/components/DevisLecture';
import SuiviEtapes from '@/components/SuiviEtapes';
import { usePapillons } from '@/components/Papillon';
import { Car, MessageCircle, Phone, Radio, Receipt, UserRound } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';

const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const nomEtape = (etape) => [...SUIVI].reverse().find((s) => rangEtape(s.etapes[0]) <= rangEtape(etape))?.admin;

// Back-office : toutes les missions en cours, en direct (étapes, positions, devis à valider)
export default function Direct({ onCompte }) {
  const [missions, setMissions] = useState(null);
  const [evenements, setEvenements] = useState({}); // id mission -> événements
  const [ouverte, setOuverte] = useState(null);
  const [chat, setChat] = useState(null);
  const [bulles, ajouterBulle] = usePapillons();
  const liste = useRef([]);

  async function charger() {
    const hier = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data } = await supabase.from('requetes')
      .select('*, prestataires(nom, whatsapp), devis_lignes(*)')
      .not('etape', 'is', null).neq('statut', 'annulee')
      .or(`etape.neq.facturee,facture_le.gt."${hier}"`)
      .order('created_at', { ascending: false }).limit(60);
    const ms = (data || []).map((r) => ({ ...r, devis_lignes: (r.devis_lignes || []).sort((a, b) => a.position - b.position) }));
    liste.current = ms;
    setMissions(ms);
    onCompte?.(ms.filter((r) => r.etape === 'devis_a_valider' || (r.etape === 'arrive' && !r.arrivee_confirmee_le)).length);
    if (ms.length) {
      const { data: ev } = await supabase.from('mission_evenements').select('requete_id, etape, created_at')
        .in('requete_id', ms.map((r) => r.id)).order('id');
      const parMission = {};
      (ev || []).forEach((e) => { (parMission[e.requete_id] ||= []).push(e); });
      setEvenements(parMission);
    }
  }

  useEffect(() => {
    charger();
    const canal = supabase.channel('back-office-direct')
      // Chaque étape franchie : bulle animée + mise à jour
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mission_evenements' }, (p) => {
        const r = liste.current.find((x) => x.id === p.new.requete_id);
        const message = BULLES.admin[p.new.etape];
        if (message) {
          const qui = r ? `${r.prestataires?.nom || 'Prestataire'} · ${trouverMetier(r.metier_slug)?.nom || ''}` : '';
          ajouterBulle(message, qui, ['arrivee_contestee', 'devis_refuse'].includes(p.new.etape) ? 'rouge' : p.new.etape === 'devis_a_valider' ? 'jaune' : 'vert');
        }
        charger();
      })
      // Position des prestataires en route
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'requetes' }, (p) => {
        setMissions((ms) => ms && ms.map((x) => (x.id === p.new.id ? { ...x, presta_lat: p.new.presta_lat, presta_lng: p.new.presta_lng, presta_pos_le: p.new.presta_pos_le } : x)));
      })
      .subscribe();
    const t = setInterval(charger, 30000); // secours si le temps réel n'est pas activé
    return () => { supabase.removeChannel(canal); clearInterval(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function rpc(fn, args) {
    const { error } = await supabase.rpc(fn, args);
    if (error) { alert(error.message); return false; }
    charger();
    return true;
  }

  if (missions === null) return <p className="vide">Chargement…</p>;

  const aValider = missions.filter((r) => r.etape === 'devis_a_valider');
  const enRoute = missions.filter((r) => r.etape === 'en_route');
  const compte = (etapes) => missions.filter((r) => etapes.includes(r.etape)).length;

  return (
    <>
      <div className="entete">
        <h1 style={{ fontSize: 22 }}>Missions en direct</h1>
        <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={charger}>↻</button>
      </div>

      <div className="tableau-bord">
        <div className={aValider.length ? 'alerte' : ''}><b>{aValider.length}</b><span>Devis à valider</span></div>
        <div><b>{compte(['a_accepter', 'acceptee'])}</b><span>À démarrer</span></div>
        <div><b>{enRoute.length}</b><span>En route</span></div>
        <div><b>{compte(['arrive', 'diagnostic_fait', 'devis_envoye', 'devis_refuse', 'devis_accepte'])}</b><span>Sur place</span></div>
        <div><b>{compte(['travaux'])}</b><span>Travaux</span></div>
        <div><b>{compte(['facturee'])}</b><span>Terminées (24 h)</span></div>
      </div>

      {enRoute.some((r) => r.presta_lat != null) && (
        <section className="carte">
          <h2 className="titre-icone"><Car size={19} /> Prestataires en route</h2>
          <Carte hauteur={260} points={enRoute.flatMap((r) => [
            ...(r.presta_lat != null ? [{ lat: r.presta_lat, lng: r.presta_lng, type: 'presta', titre: `${r.prestataires?.nom} · ${heure(r.presta_pos_le)}` }] : []),
            ...(r.latitude != null ? [{ lat: r.latitude, lng: r.longitude, type: 'client', titre: `Client · ${r.client_nom || r.client_telephone}` }] : []),
          ])} />
          <Legende elements={[['presta', 'Prestataire'], ['client', 'Client']]} />
        </section>
      )}

      {/* ---------- Devis à valider : on ajoute les frais Yawilink ---------- */}
      {aValider.map((r) => <ValiderDevis key={r.id} r={r} onValide={(frais) => rpc('valider_devis', { p_id: r.id, p_frais: frais })}
        onRenvoi={(motif) => rpc('renvoyer_devis', { p_id: r.id, p_motif: motif })} />)}

      {missions.length === 0 && <p className="vide">Aucune mission en cours.</p>}

      {/* ---------- Toutes les missions ---------- */}
      {missions.map((r) => {
        const m = trouverMetier(r.metier_slug);
        const ev = evenements[r.id] || [];
        const dernier = ev[ev.length - 1];
        const aConfirmer = r.etape === 'arrive' && r.arrivee_le && !r.arrivee_confirmee_le;
        const conteste = aConfirmer && ev.some((e) => e.etape === 'arrivee_contestee' && e.created_at > r.arrivee_le);
        return (
          <div key={r.id} className={`carte ${aConfirmer || r.etape === 'devis_a_valider' ? 'carte-alerte' : ''}`} style={{ gap: 10, opacity: r.etape === 'facturee' ? 0.7 : 1 }}>
            <div className="entete">
              <b style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeMetier slug={r.metier_slug} taille={30} /> {m?.nom} · {r.prestataires?.nom}</b>
              <span className={`etat ${ETAPES[r.etape]?.classe || ''}`}>{nomEtape(r.etape)}</span>
            </div>
            <SuiviEtapes mission={r} evenements={ev} role="admin" compact />
            <span className="petit">
              <UserRound size={15} className="ico-inline" />{r.client_nom || 'Client'} · {r.client_telephone}
              {dernier && <> · dernière étape à {heure(dernier.created_at)}</>}
              {r.montant_total ? <> · {gnf(r.montant_total)}{r.frais_yawilink ? ` (frais ${gnf(r.frais_yawilink)})` : ''}</> : null}
            </span>
            {r.etape === 'en_route' && r.presta_pos_le && <span className="petit"><Radio size={15} className="ico-inline" />Position reçue à {heure(r.presta_pos_le)}</span>}

            {aConfirmer && (
              <div className={conteste ? 'erreur' : 'info'} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {conteste ? 'Le client dit que le prestataire n\'est pas encore arrivé.' : `Arrivé à ${heure(r.arrivee_le)} · en attente de la confirmation du client.`}
                <button className="btn btn-blanc btn-petit" onClick={() => confirm('Vous avez vérifié avec le client ? Confirmer l\'arrivée pour lui.') && rpc('confirmer_arrivee', { p_id: r.id, p_oui: true })}>Confirmer pour le client</button>
              </div>
            )}

            <div className="ligne" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={() => setOuverte(ouverte === r.id ? null : r.id)}>{ouverte === r.id ? 'Masquer' : 'Étapes et heures'}</button>
              <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={() => setChat(chat === r.id ? null : r.id)}><MessageCircle size={17} /> Messages</button>
              <a className="btn btn-blanc btn-petit" style={{ width: 'auto' }} href={lienAppel(r.client_telephone)}><Phone size={17} /> Client</a>
              {r.prestataires && <a className="btn btn-blanc btn-petit" style={{ width: 'auto' }} href={lienAppel(r.prestataires.whatsapp)}><Phone size={17} /> Prestataire</a>}
              {r.prestataires && <a className="btn btn-blanc btn-petit" style={{ width: 'auto' }} href={lienWhatsApp(r.prestataires.whatsapp, `Bonjour ${r.prestataires.nom}, ici l'équipe Yawilink.`)} target="_blank" rel="noreferrer">WhatsApp</a>}
            </div>
            {ouverte === r.id && <SuiviEtapes mission={r} evenements={ev} role="admin" />}
            {chat === r.id && <Chat requeteId={r.id} monRole="admin" titre="Messages (client, prestataire, Yawilink)" vide="Aucun message." />}
          </div>
        );
      })}
      {bulles}
    </>
  );
}

function ValiderDevis({ r, onValide, onRenvoi }) {
  const [frais, setFrais] = useState(() => (r.frais_yawilink > 0 ? r.frais_yawilink : fraisParDefaut(r.montant_prestataire)));
  const [envoi, setEnvoi] = useState(false);
  const m = trouverMetier(r.metier_slug);
  const f = Math.max(0, Math.round(Number(frais) || 0));
  const totalClient = (Number(r.montant_prestataire) || 0) + f;

  return (
    <section className="carte carte-alerte">
      <div className="entete">
        <h2 className="titre-icone"><Receipt size={19} /> Devis à valider · {m?.nom}</h2>
        <span className="petit">{r.prestataires?.nom}</span>
      </div>
      {r.diagnostic && <p className="petit">Diagnostic : {r.diagnostic}</p>}
      <DevisLecture lignes={r.devis_lignes} total={r.montant_prestataire} titre="Devis du prestataire" />
      <div className="champ">
        <label>Frais Yawilink (GNF)</label>
        <input type="number" inputMode="numeric" min="0" step="500" value={frais} onChange={(e) => setFrais(e.target.value)} />
        <div className="puces">
          {[0.05, 0.1, 0.15].map((t) => (
            <button key={t} type="button" className="puce" onClick={() => setFrais(Math.round((r.montant_prestataire * t) / 500) * 500)}>{t * 100} %</button>
          ))}
        </div>
      </div>
      <div className="total-devis"><span>Total pour le client</span><b>{gnf(totalClient)}</b></div>
      <div className="grille2" style={{ gap: 8 }}>
        <button className="btn btn-blanc btn-petit" disabled={envoi} onClick={async () => {
          const motif = prompt('Que doit corriger le prestataire ?');
          if (!motif) return;
          setEnvoi(true); await onRenvoi(motif); setEnvoi(false);
        }}>Renvoyer au prestataire</button>
        <button className="btn btn-vert btn-petit" disabled={envoi} onClick={async () => {
          if (!confirm(`Envoyer au client un devis de ${gnf(totalClient)} (dont ${gnf(f)} de frais Yawilink) ?`)) return;
          setEnvoi(true); await onValide(f); setEnvoi(false);
        }}>Envoyer au client</button>
      </div>
    </section>
  );
}
