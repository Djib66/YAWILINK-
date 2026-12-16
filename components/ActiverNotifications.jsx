'use client';
import { useEffect, useState } from 'react';
import { BellRing, BellOff, X } from 'lucide-react';
import { T } from '@/lib/affichage';
import { etatPush, activerPush, desactiverPush } from '@/lib/push';

const MASQUE = 'yawilink-notif-plus-tard';

// Proposer les notifications sur le téléphone, même application fermée.
// mode « bandeau » : carte qui disparaît une fois activé (ou « Plus tard ») ; mode « reglage » : interrupteur permanent.
export default function ActiverNotifications({ mode = 'bandeau' }) {
  const [etat, setEtat] = useState(null);
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState('');
  const [cache, setCache] = useState(true);

  useEffect(() => {
    etatPush().then(setEtat).catch(() => setEtat('impossible'));
    try { setCache(mode === 'bandeau' && Date.now() - Number(localStorage.getItem(MASQUE) || 0) < 3 * 864e5); } catch { setCache(false); }
  }, [mode]);

  async function activer() {
    setErreur(''); setAttente(true);
    try { await activerPush(); setEtat('actif'); }
    catch (e) { setErreur(e.message); setEtat(await etatPush().catch(() => 'impossible')); }
    setAttente(false);
  }
  async function couper() {
    setAttente(true);
    await desactiverPush().catch(() => {});
    setEtat('inactif'); setAttente(false);
  }
  function plusTard() {
    try { localStorage.setItem(MASQUE, String(Date.now())); } catch { /* rien */ }
    setCache(true);
  }

  if (!etat || etat === 'impossible') return null;

  if (mode === 'reglage') {
    return (
      <div className="reglage-push">
        <div>
          <b><T>Notifications sur ce téléphone</T></b>
          <div className="petit">
            <T>{etat === 'actif' ? 'Activées : vous êtes prévenu même application fermée.'
              : etat === 'refuse' ? 'Bloquées dans les réglages du téléphone. Autorisez Yawilink puis revenez ici.'
              : etat === 'installer' ? 'Sur iPhone : touchez Partager puis « Sur l\'écran d\'accueil », ouvrez Yawilink depuis l\'icône, puis activez ici.'
              : 'Soyez prévenu même quand l\'application est fermée.'}</T>
          </div>
          {erreur && <div className="petit" style={{ color: 'var(--rouge, #C0392B)' }}><T>{erreur}</T></div>}
        </div>
        {etat === 'actif' && <button className="btn btn-blanc" disabled={attente} onClick={couper}><BellOff size={16} /> <T>Couper</T></button>}
        {etat === 'inactif' && <button className="btn btn-vert" disabled={attente} onClick={activer}><BellRing size={16} /> <T>Activer</T></button>}
      </div>
    );
  }

  if (cache || etat !== 'inactif') return null;
  return (
    <div className="bandeau-push" role="region" aria-label="Notifications">
      <span className="bandeau-push-ico"><BellRing size={20} /></span>
      <div style={{ flex: 1 }}>
        <b><T>Ne ratez rien</T></b>
        <div className="petit"><T>Recevez les messages, devis et étapes de vos missions, même application fermée.</T></div>
        {erreur && <div className="petit" style={{ color: 'var(--rouge, #C0392B)' }}><T>{erreur}</T></div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button className="btn btn-vert" disabled={attente} onClick={activer}><T>{attente ? 'Un instant…' : 'Activer les notifications'}</T></button>
        </div>
      </div>
      <button className="bandeau-push-fermer" onClick={plusTard} aria-label="Plus tard"><X size={18} /></button>
    </div>
  );
}
