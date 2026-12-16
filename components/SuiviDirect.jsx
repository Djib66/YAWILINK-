'use client';
import { useEffect, useRef, useState } from 'react';
import Carte, { Legende, cap } from '@/components/Carte';
import { distanceKm } from '@/lib/position';
import { supabase } from '@/lib/supabase';
import { T, useT } from '@/lib/affichage';
import { Navigation } from 'lucide-react';

// Vitesse moyenne en ville retenue pour l'estimation, et détour moyen des routes par rapport à la ligne droite
const VITESSE_VILLE_KMH = 20;
const DETOUR = 1.3;

const heure = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// Envoie la position du téléphone toutes les 15 s tant que « actif » est vrai et la page ouverte
export function usePartagePosition(actif, envoyer) {
  const [etat, setEtat] = useState('inactif'); // inactif | partage | refuse | indisponible
  const fn = useRef(envoyer);
  fn.current = envoyer;
  useEffect(() => {
    if (!actif) { setEtat('inactif'); return undefined; }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) { setEtat('indisponible'); return undefined; }
    let dernier = 0;
    const veille = navigator.geolocation.watchPosition((x) => {
      setEtat('partage');
      if (Date.now() - dernier < 15000) return;
      dernier = Date.now();
      fn.current(x.coords.latitude, x.coords.longitude);
    }, (e) => setEtat(e.code === 1 ? 'refuse' : 'indisponible'), { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(veille);
  }, [actif]);
  return etat;
}

// Suivi en direct d'une mission : les deux positions, la direction, la distance et le temps estimé.
// role : 'client' (je suis le client), 'pro' (je suis le prestataire) ou 'admin'
export default function SuiviDirect({ mission: r, role, nomPresta, hauteur = 280 }) {
  const t = useT();
  const presta = r.presta_lat != null ? { lat: r.presta_lat, lng: r.presta_lng } : null;
  const clientDirect = r.client_pos_lat != null && r.client_pos_le && Date.now() - new Date(r.client_pos_le).getTime() < 30 * 60000
    ? { lat: r.client_pos_lat, lng: r.client_pos_lng } : null;
  const client = clientDirect || (r.latitude != null ? { lat: r.latitude, lng: r.longitude } : null);

  // Direction et mouvement : calculés à partir des positions successives du prestataire
  const historique = useRef([]);
  const [direction, setDirection] = useState(null);
  const [immobileDepuis, setImmobileDepuis] = useState(null);
  const [vitesse, setVitesse] = useState(null);
  const [, rafraichir] = useState(0);

  useEffect(() => {
    if (!presta || !r.presta_pos_le) return;
    const h = historique.current;
    const quand = new Date(r.presta_pos_le).getTime();
    const dernier = h[h.length - 1];
    if (dernier && dernier.quand === quand) return;
    h.push({ ...presta, quand });
    if (h.length > 8) h.shift();
    if (dernier) {
      const km = distanceKm(dernier, presta);
      const heures = (quand - dernier.quand) / 3600000;
      if (km >= 0.02) {
        setDirection(cap(dernier, presta));
        setImmobileDepuis(null);
        if (heures > 0) setVitesse(km / heures);
      } else if (!immobileDepuis) {
        setImmobileDepuis(dernier.quand);
      }
    }
  }, [r.presta_lat, r.presta_lng, r.presta_pos_le]); // eslint-disable-line react-hooks/exhaustive-deps

  // Les « il y a x min » avancent tout seuls
  useEffect(() => {
    const id = setInterval(() => rafraichir((x) => x + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const directionVersClient = presta && client ? cap(presta, client) : null;
  const km = presta && client ? distanceKm(presta, client) : null;
  const v = vitesse && vitesse > 4 && vitesse < 90 ? vitesse : VITESSE_VILLE_KMH;
  const minutes = km != null ? Math.max(1, Math.round((km * DETOUR / v) * 60)) : null;
  const ilYa = r.presta_pos_le ? Math.round((Date.now() - new Date(r.presta_pos_le).getTime()) / 60000) : null;
  const signalPerdu = ilYa != null && ilYa >= 3;
  const arret = immobileDepuis && Date.now() - immobileDepuis > 3 * 60000;

  let etat = null;
  if (r.etape === 'acceptee') etat = t('Pas encore parti');
  else if (!presta) etat = t('Position pas encore reçue');
  else if (signalPerdu) etat = t('Dernière position il y a {n} min', { n: ilYa });
  else if (km != null && km < 0.15) etat = t('Tout près de vous');
  else if (arret) etat = t('À l\'arrêt depuis {n} min', { n: Math.round((Date.now() - immobileDepuis) / 60000) });
  else if (direction != null) etat = t('En mouvement');
  else etat = t('En route');

  const moiClient = role === 'client';
  const nom = nomPresta || t('Le prestataire');
  const points = [
    ...(client ? [{ id: 'client', ...client, type: moiClient ? 'moi' : 'client', titre: moiClient ? t('Vous') : t('Client'), initiales: moiClient ? undefined : 'C' }] : []),
    ...(presta ? [{ id: 'presta', ...presta, type: 'presta', titre: nom, cap: direction ?? directionVersClient ?? 0 }] : []),
  ];

  return (
    <div className="suivi-direct">
      <div className="suivi-chiffres">
        <div><span className="petit"><T>Distance</T></span><b>{km == null ? '—' : km < 1 ? `${Math.round(km * 1000)} m` : `${String(km).replace('.', ',')} km`}</b></div>
        <div><span className="petit"><T>Arrivée estimée</T></span><b>{minutes == null ? '—' : km < 0.15 ? t('Maintenant') : t('environ {n} min', { n: minutes })}</b></div>
        <div><span className="petit"><T>État</T></span><b className={signalPerdu || arret ? 'attention' : ''}>{etat}</b></div>
      </div>
      <Carte hauteur={hauteur} points={points} trajet={presta && client ? [presta, client] : null} outils />
      <Legende elements={moiClient ? [['moi', 'Vous'], ['presta', 'Prestataire']] : [['presta', 'Prestataire'], ['client', 'Client']]} />
      <span className="petit">
        {r.presta_pos_le && <>{t('Position du prestataire à {h}', { h: heure(r.presta_pos_le) })}. </>}
        {clientDirect ? t('Position du client en direct.') : client ? t('Adresse indiquée dans la demande.') : ''}
        {' '}{t('Temps estimé à titre indicatif.')}
      </span>
      {role === 'pro' && client && (
        <a className="btn btn-blanc btn-petit" href={`https://www.openstreetmap.org/directions?to=${client.lat}%2C${client.lng}`} target="_blank" rel="noreferrer"><Navigation size={18} /> <T>Itinéraire jusqu'au client</T></a>
      )}
    </div>
  );
}

// Code de service : le client le montre, le prestataire le saisit
export function CodeClient({ id }) {
  const [code, setCode] = useState(undefined);
  useEffect(() => {
    let fini = false;
    supabase.rpc('mon_code_service', { p_id: id }).then(({ data, error }) => { if (!fini) setCode(error ? null : data); });
    return () => { fini = true; };
  }, [id]);
  if (!code) return null;
  return (
    <section className="carte code-service">
      <h2><T>Votre code de service</T></h2>
      <div className="code-chiffres" aria-label={code.split('').join(' ')}>{code.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
      <p className="petit"><T>Donnez ce code au prestataire seulement quand il est devant vous. Il le saisit dans son application : le service commence et Yawilink sait que vous vous êtes rencontrés.</T></p>
    </section>
  );
}

export function SaisieCode({ id, onValide }) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [envoi, setEnvoi] = useState(false);
  async function valider(e) {
    e.preventDefault();
    if (!/^\d{4}$/.test(code)) { setMessage('Le code contient 4 chiffres.'); return; }
    setEnvoi(true); setMessage('');
    const { data, error } = await supabase.rpc('valider_code_service', { p_id: id, p_code: code });
    setEnvoi(false);
    if (error) { setMessage(error.message); return; }
    if (data === 'ok') { setCode(''); onValide?.(); return; }
    if (data === 'bloque') { setMessage('Trop d\'erreurs : la saisie est bloquée 10 minutes. Yawilink est prévenu.'); return; }
    const reste = String(data).split(':')[1];
    setMessage(`Code incorrect. Il reste ${reste} essai(s).`);
    setCode('');
  }
  return (
    <form className="carte code-service" onSubmit={valider}>
      <h2>Code de service du client</h2>
      <p className="petit">Devant le client, demandez-lui son code à 4 chiffres. Le saisir confirme votre arrivée et lance le service.</p>
      <input className="code-saisie" inputMode="numeric" autoComplete="one-time-code" pattern="\d{4}" maxLength={4} placeholder="• • • •"
        value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))} aria-label="Code à 4 chiffres" />
      {message && <div className="erreur">{message}</div>}
      <button className="btn btn-vert" disabled={envoi || code.length !== 4}>Valider le code et commencer</button>
    </form>
  );
}
