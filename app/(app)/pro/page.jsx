'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, lienWhatsApp, masquerNumero } from '@/lib/supabase';
import Link from 'next/link';
import { demanderPosition, distanceKm, formaterDistance } from '@/lib/position';
import { trouverMetier } from '@/lib/metiers';
import { ETAPES, gnf } from '@/lib/mission';

const LIBELLES = { nouvelle: 'Nouvelle', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };
const STATUTS = {
  en_attente: 'Votre dossier est en cours de vérification. Votre profil sera visible dès sa validation.',
  refuse: 'Votre dossier a été refusé.',
  suspendu: 'Votre profil est suspendu. Contactez l\'équipe Yawilink.',
};

export default function EspacePro() {
  const router = useRouter();
  const [p, setP] = useState(null);
  const [demandes, setDemandes] = useState([]);
  const [missions, setMissions] = useState([]);
  const [suivi, setSuivi] = useState(null); // id de la demande suivie en direct
  const [message, setMessage] = useState('');
  const veille = useRef(null);
  const dernierEnvoi = useRef(0);

  async function charger(uid) {
    const { data: presta } = await supabase.from('prestataires')
      .select('id, nom, statut, motif_refus, note_moyenne, nb_avis, latitude, longitude').eq('user_id', uid).maybeSingle();
    if (!presta) { router.replace('/pro/inscription'); return; }
    setP(presta);
    const { data } = await supabase.from('demandes')
      .select('id, client_telephone, besoin, statut, created_at, client_lat, client_lng, communes(nom), avis(note)')
      .eq('prestataire_id', presta.id).order('created_at', { ascending: false }).limit(100);
    setDemandes(data || []);
    // Missions envoyées par l'équipe Yawilink (demandes clients des pages /service)
    const { data: mis } = await supabase.from('requetes')
      .select('id, metier_slug, description, etape, statut, montant_total, repere, created_at, latitude, longitude')
      .eq('prestataire_id', presta.id).order('created_at', { ascending: false }).limit(50);
    setMissions(mis || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/pro/connexion');
      else charger(data.session.user.id);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function repondre(d) {
    if (d.statut === 'nouvelle') {
      await supabase.from('demandes').update({ statut: 'en_cours' }).eq('id', d.id);
      setDemandes((ds) => ds.map((x) => (x.id === d.id ? { ...x, statut: 'en_cours' } : x)));
    }
    window.open(lienWhatsApp(d.client_telephone, `Bonjour, ici ${p.nom} (Yawilink). Je fais suite à votre demande : « ${d.besoin} ».`), '_blank');
  }

  function couperVeille() {
    if (veille.current != null) navigator.geolocation.clearWatch(veille.current);
    veille.current = null;
  }

  useEffect(() => couperVeille, []);

  // Suivi en direct : la position est envoyée tant que cette page reste ouverte
  async function enRoute(d) {
    setMessage('');
    try {
      const pos = await demanderPosition();
      const { data: token, error } = await supabase.rpc('demarrer_suivi', { p_demande_id: d.id, p_lat: pos.lat, p_lng: pos.lng });
      if (error) throw error;
      couperVeille();
      veille.current = navigator.geolocation.watchPosition((x) => {
        const maintenant = Date.now();
        if (maintenant - dernierEnvoi.current < 10000) return;
        dernierEnvoi.current = maintenant;
        supabase.rpc('maj_position', { p_demande_id: d.id, p_lat: x.coords.latitude, p_lng: x.coords.longitude });
      }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
      setSuivi(d.id);
      setDemandes((ds) => ds.map((x) => (x.id === d.id ? { ...x, statut: 'en_cours' } : x)));
      const lien = `${window.location.origin}/suivi/${token}`;
      window.open(lienWhatsApp(d.client_telephone, `Bonjour, ici ${p.nom} (Yawilink). Je suis en route ! Suivez mon arrivée en direct : ${lien}`), '_blank');
    } catch (e) { setMessage(e.message); }
  }

  async function arreterSuivi(d) {
    couperVeille();
    setSuivi(null);
    await supabase.rpc('arreter_suivi', { p_demande_id: d.id });
  }

  async function majAtelier() {
    setMessage('');
    try {
      const pos = await demanderPosition();
      const { error } = await supabase.from('prestataires').update({ latitude: pos.lat, longitude: pos.lng }).eq('id', p.id);
      if (error) throw error;
      setP({ ...p, latitude: pos.lat, longitude: pos.lng });
      setMessage('Position de l\'atelier mise à jour.');
    } catch (e) { setMessage(e.message); }
  }

  async function terminer(d) {
    if (suivi === d.id) { couperVeille(); setSuivi(null); }
    const { data: token, error } = await supabase.rpc('terminer_demande', { p_demande_id: d.id });
    if (error) { alert(error.message); return; }
    setDemandes((ds) => ds.map((x) => (x.id === d.id ? { ...x, statut: 'terminee' } : x)));
    const lien = `${window.location.origin}/avis/${token}`;
    window.open(lienWhatsApp(d.client_telephone, `Merci d'avoir fait appel à ${p.nom} via Yawilink. Donnez votre avis ici : ${lien}`), '_blank');
  }

  async function deconnexion() {
    await supabase.auth.signOut();
    router.replace('/pro/connexion');
  }

  if (!p) return <p className="vide">Chargement…</p>;
  const nb = (s) => demandes.filter((d) => d.statut === s).length;

  return (
    <>
      <div className="entete">
        <span className="surtitre">Espace pro</span>
        {p.statut === 'valide' && <span className="badge">✔ Vérifié</span>}
      </div>
      {p.statut !== 'valide' && (
        <div className={p.statut === 'en_attente' ? 'info' : 'erreur'}>
          {STATUTS[p.statut]}{p.statut === 'refuse' && p.motif_refus ? ` Motif : ${p.motif_refus}` : ''}
        </div>
      )}
      {p.latitude == null && (
        <div className="erreur" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          Ajoutez la position de votre atelier pour apparaître avec la distance chez les clients.
          <button className="btn btn-blanc btn-petit" onClick={majAtelier}>Je suis à mon atelier : enregistrer ma position</button>
        </div>
      )}
      {message && <div className="info">{message}</div>}
      {suivi && <div className="info"><b>Suivi en direct actif.</b> Gardez cette page ouverte pendant le trajet : le client voit votre position.</div>}
      <h1 style={{ fontSize: 24 }}>Mes missions Yawilink</h1>
      {missions.length === 0 && <p className="petit">Aucune mission pour le moment. L'équipe Yawilink vous envoie ici les clients proches de vous.</p>}
      {missions.map((x) => {
        const met = trouverMetier(x.metier_slug);
        const et = ETAPES[x.etape];
        const aFaire = x.etape && x.etape !== 'facturee' && x.etape !== 'devis_envoye';
        return (
          <Link key={x.id} href={`/pro/mission/${x.id}`} className={`carte carte-lien ${x.etape === 'a_accepter' ? 'carte-alerte' : ''}`} style={{ gap: 8 }}>
            <div className="entete">
              <span className={`etat ${et?.classe || ''}`}>{et?.court || x.statut}</span>
              <span className="petit" style={{ fontSize: 12 }}>{new Date(x.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <b style={{ fontSize: 15 }}>{met?.icone} {x.description}</b>
            <span className="petit">
              {x.latitude != null && p.latitude != null ? `${formaterDistance(distanceKm({ lat: p.latitude, lng: p.longitude }, { lat: x.latitude, lng: x.longitude }))} de l'atelier` : (x.repere || '')}
              {x.montant_total ? ` · ${gnf(x.montant_total)}` : ''}
            </span>
            {aFaire && <span className="action-suivante">{x.etape === 'a_accepter' ? 'Accepter ou refuser →' : 'Continuer →'}</span>}
          </Link>
        );
      })}

      <h2 style={{ fontSize: 18, marginTop: 8 }}>Demandes directes</h2>
      <div className="grille3">
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb('nouvelle')}</b><span className="petit" style={{ fontSize: 12 }}>Nouvelles</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb('en_cours')}</b><span className="petit" style={{ fontSize: 12 }}>En cours</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{p.nb_avis ? `★ ${p.note_moyenne}` : '—'}</b><span className="petit" style={{ fontSize: 12 }}>Ma note</span></div>
      </div>
      {demandes.length === 0 && <p className="vide">Aucune demande pour le moment.</p>}
      {demandes.map((d) => (
        <div key={d.id} className="carte">
          <div className="entete">
            <span className={`etat etat-${d.statut}`}>{LIBELLES[d.statut]}</span>
            <span className="petit" style={{ fontSize: 12 }}>{d.communes?.nom ? `${d.communes.nom} · ` : ''}{new Date(d.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
          </div>
          <p style={{ fontSize: 15 }}>{d.besoin}</p>
          <span className="petit">{masquerNumero(d.client_telephone)}{d.client_lat != null && p.latitude != null ? ` · ${formaterDistance(distanceKm({ lat: p.latitude, lng: p.longitude }, { lat: d.client_lat, lng: d.client_lng }))} de l'atelier` : ''}</span>
          {(d.statut === 'nouvelle' || d.statut === 'en_cours') && (
            <button className="btn btn-vert btn-petit" onClick={() => repondre(d)}>Répondre sur WhatsApp</button>
          )}
          {(d.statut === 'nouvelle' || d.statut === 'en_cours') && (suivi === d.id
            ? <button className="btn btn-rouge btn-petit" onClick={() => arreterSuivi(d)}>Arrêter le suivi en direct</button>
            : <button className="btn btn-blanc btn-petit" onClick={() => enRoute(d)}>Je suis en route (suivi en direct)</button>
          )}
          {d.statut === 'en_cours' && (
            <>
              <button className="btn btn-blanc btn-petit" style={{ borderColor: 'var(--vert)', color: 'var(--vert)' }} onClick={() => terminer(d)}>Marquer comme terminée</button>
              <p className="petit" style={{ fontSize: 12 }}>Le client recevra un lien WhatsApp pour laisser un avis.</p>
            </>
          )}
          {d.statut === 'terminee' && <span className="petit">{d.avis?.note ? `Avis reçu : ${'★'.repeat(d.avis.note)}` : 'En attente de l\'avis du client'}</span>}
        </div>
      ))}
      {p.latitude != null && <button className="btn btn-blanc btn-petit" onClick={majAtelier}>Mettre à jour la position de mon atelier</button>}
      <button className="btn btn-blanc btn-petit" onClick={deconnexion}>Se déconnecter</button>
    </>
  );
}
