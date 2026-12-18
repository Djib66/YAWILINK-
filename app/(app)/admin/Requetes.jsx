'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase, lienWhatsApp } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { distanceKm, formaterDistance } from '@/lib/position';
import Carte, { Legende } from '@/components/Carte';
import Chat from '@/components/Chat';
import { ETAPES, gnf } from '@/lib/mission';
import { MapPin, MapPinOff, MessageCircle, NotebookPen, Phone, UserRound } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';

const LIBELLES = { nouvelle: 'Nouvelle', en_traitement: 'En traitement', assignee: 'Chez le prestataire', terminee: 'Terminée', annulee: 'Annulée' };
const FILTRES = [
  { id: 'a_traiter', nom: 'À traiter', statuts: ['nouvelle', 'en_traitement', 'assignee'] },
  { id: 'toutes', nom: 'Toutes', statuts: null },
];

// Requêtes envoyées par les clients depuis /service/[slug] (option « Écrire et envoyer une photo »)
export default function Requetes({ onCompte, filtreExterne }) {
  const [filtreInterne, setFiltre] = useState('a_traiter');
  const filtre = filtreExterne || filtreInterne;
  const filtreRef = useRef(filtre);
  filtreRef.current = filtre; // le temps réel recharge avec le filtre affiché
  const [requetes, setRequetes] = useState(null);
  const [prestataires, setPrestataires] = useState([]);
  const [photos, setPhotos] = useState({}); // id requête -> URLs signées
  const [chatOuvert, setChatOuvert] = useState(null);

  async function charger() {
    let req = supabase.from('requetes')
      .select('*, prestataires(nom, whatsapp)')
      .order('created_at', { ascending: false }).limit(100);
    const f = FILTRES.find((x) => x.id === filtreRef.current);
    if (f.statuts) req = req.in('statut', f.statuts);
    const { data } = await req;
    setRequetes(data || []);
    onCompte?.((data || []).filter((r) => r.statut === 'nouvelle').length);

    // URLs temporaires des photos (bucket privé)
    const urls = {};
    await Promise.all((data || []).filter((r) => r.photos?.length).map(async (r) => {
      const { data: s } = await supabase.storage.from('requetes').createSignedUrls(r.photos, 3600);
      urls[r.id] = (s || []).map((x) => x.signedUrl).filter(Boolean);
    }));
    setPhotos(urls);
  }

  useEffect(() => { charger(); }, [filtre]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    supabase.from('prestataires').select('id, nom, whatsapp, latitude, longitude, adresse, metiers(slug), prestataire_communes(communes(nom))')
      .eq('statut', 'valide').eq('demo', false).order('nom').then(({ data }) => setPrestataires(data || []));

    // Nouvelle requête : on recharge automatiquement (Supabase Realtime, s'il est activé sur la table)
    const canal = supabase.channel('requetes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'requetes' }, () => charger())
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function changer(r, champs) {
    const { error } = await supabase.from('requetes').update(champs).eq('id', r.id);
    if (error) { alert(error.message); return; }
    charger();
  }

  // Le prestataire reçoit une notification dans son espace pro (déclencheur en base)
  async function assigner(r, prestaId) {
    const p = prestataires.find((x) => x.id === prestaId);
    if (!p) return;
    if (!confirm(`Envoyer cette mission à ${p.nom} ? Il la recevra dans son espace pro.`)) return;
    await changer(r, { prestataire_id: p.id, statut: 'assignee' });
  }

  if (requetes === null) return <p className="vide">Chargement…</p>;

  return (
    <>
      {!filtreExterne && (
        <>
          <div className="entete">
            <h1 style={{ fontSize: 22 }}>Demandes clients</h1>
            <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={charger}>↻</button>
          </div>
          <div className="puces">
            {FILTRES.map((f) => (
              <button key={f.id} className={`puce ${filtre === f.id ? 'on' : ''}`} onClick={() => setFiltre(f.id)}>{f.nom}</button>
            ))}
          </div>
        </>
      )}
      {requetes.length === 0 && <p className="vide">Aucune demande.</p>}
      {requetes.map((r) => {
        const m = trouverMetier(r.metier_slug);
        const client = r.latitude != null ? { lat: r.latitude, lng: r.longitude } : null;
        // Prestataires du métier, du plus proche au plus loin (si on connaît la position du client)
        const candidats = prestataires
          .filter((p) => p.metiers?.slug === r.metier_slug)
          .map((p) => ({ ...p, km: client && p.latitude != null ? distanceKm(client, { lat: p.latitude, lng: p.longitude }) : null }))
          .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
        const enCours = ['nouvelle', 'en_traitement', 'assignee'].includes(r.statut);
        return (
          <div key={r.id} className="carte" style={{ gap: 10, opacity: ['terminee', 'annulee'].includes(r.statut) ? 0.6 : 1 }}>
            <div className="entete">
              <span className={`etat etat-${r.statut}`}>{LIBELLES[r.statut]}</span>
              <span className="petit" style={{ fontSize: 12 }}>{new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <b style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 10 }}><IconeMetier slug={r.metier_slug} taille={34} /> {m?.nom || r.metier_slug}</b>
            {r.prestataires && r.etape && (
              <div className="info" style={{ padding: 10 }}>
                <b>{r.prestataires.nom}</b> · {ETAPES[r.etape]?.nom}
                {r.montant_total ? <> · {gnf(r.montant_total)}</> : null}
                {r.facture_numero ? <> · facture {r.facture_numero}</> : null}
                {['devis_envoye', 'devis_accepte', 'devis_refuse', 'facturee'].includes(r.etape) && (
                  <> · <a href={`/mission/${r.client_token}`} target="_blank" rel="noreferrer">voir {r.etape === 'facturee' ? 'la facture' : 'le devis'}</a></>
                )}
              </div>
            )}
            {r.prestataires && (
              <div className="ligne" style={{ gap: 8 }}>
                <span className="petit" style={{ flex: 1 }}>Joindre {r.prestataires.nom} :</span>
                <a className="btn btn-blanc btn-petit" style={{ width: 'auto' }} href={lienAppel(r.prestataires.whatsapp)} aria-label="Appeler le prestataire"><Phone size={18} /></a>
                <a className="btn btn-blanc btn-petit" style={{ width: 'auto' }} href={lienWhatsApp(r.prestataires.whatsapp, `Bonjour ${r.prestataires.nom}, ici l'équipe Yawilink au sujet d'une mission.`)} target="_blank" rel="noreferrer">WhatsApp</a>
              </div>
            )}
            {r.note_admin && <span className="petit" style={{ whiteSpace: 'pre-line' }}><NotebookPen size={15} className="ico-inline" />{r.note_admin}</span>}
            <p style={{ fontSize: 15 }}>{r.description}</p>

            {photos[r.id]?.length > 0 && (
              <div className="grille3">
                {photos[r.id].map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Photo du client" className="photo" /></a>)}
              </div>
            )}

            {client && enCours && (
              <>
                <Carte hauteur={220} points={[
                  { ...client, type: 'client', titre: `Client · ${r.client_telephone}` },
                  ...candidats.filter((p) => p.km != null).slice(0, 5).map((p) => ({ lat: p.latitude, lng: p.longitude, type: 'presta', titre: `${p.nom} · ${formaterDistance(p.km)}` })),
                ]} />
                <Legende elements={[['client', 'Client'], ['presta', `${m?.nom || 'Prestataire'} (5 plus proches)`]]} />
              </>
            )}

            <div className="pile" style={{ gap: 4 }}>
              {r.latitude
                ? <a href={`https://maps.google.com/?q=${r.latitude},${r.longitude}`} target="_blank" rel="noreferrer"><MapPin size={15} className="ico-inline" />Voir sur la carte (à ~{r.precision_m ?? '?'} m près)</a>
                : <span className="petit"><MapPinOff size={15} className="ico-inline" />Pas de position GPS</span>}
              {r.repere && <span className="petit">Repère : {r.repere}</span>}
              <span className="petit"><UserRound size={15} className="ico-inline" />{r.client_nom || 'Client'} · {r.client_telephone}</span>
            </div>

            <div className="grille2" style={{ gap: 8 }}>
              <a className="btn btn-vert btn-petit" href={lienAppel(r.client_telephone)}><Phone size={18} /> Appeler</a>
              <a className="btn btn-blanc btn-petit" href={lienWhatsApp(r.client_telephone, 'Bonjour, ici Yawilink au sujet de votre demande.')} target="_blank" rel="noreferrer">WhatsApp</a>
            </div>

            <button className="btn btn-blanc btn-petit" onClick={() => setChatOuvert(chatOuvert === r.id ? null : r.id)}><MessageCircle size={18} /> {chatOuvert === r.id ? 'Masquer les messages' : 'Messages de la mission'}</button>
            {chatOuvert === r.id && <Chat requeteId={r.id} monRole="admin" titre="Messages (client, prestataire, Yawilink)" vide="Aucun message." />}

            {r.statut === 'nouvelle' && (
              <button className="btn btn-noir btn-petit" onClick={() => changer(r, { statut: 'en_traitement' })}>Je m'en occupe</button>
            )}

            {enCours && (
              <div className="champ">
                <label>{r.prestataires ? `Prestataire : ${r.prestataires.nom}` : 'Envoyer à un prestataire'}</label>
                <select value="" onChange={(e) => assigner(r, e.target.value)}>
                  <option value="">{candidats.length ? (r.prestataires ? 'Changer de prestataire…' : 'Choisir…') : `Aucun ${m?.nom?.toLowerCase() || 'prestataire'} validé`}</option>
                  {candidats.map((p) => (
                    <option key={p.id} value={p.id}>{p.nom}{p.km != null ? ` · ${formaterDistance(p.km)}` : ''} — {p.adresse || p.prestataire_communes.map((z) => z.communes?.nom).join(', ')}</option>
                  ))}
                </select>
              </div>
            )}

            {['en_traitement', 'assignee'].includes(r.statut) && (
              <div className="grille2" style={{ gap: 8 }}>
                <button className="btn btn-rouge btn-petit" onClick={() => confirm('Annuler cette demande ?') && changer(r, { statut: 'annulee' })}>Annuler</button>
                <button className="btn btn-blanc btn-petit" onClick={() => changer(r, { statut: 'terminee' })}>Terminée</button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
