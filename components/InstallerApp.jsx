'use client';
import { useEffect, useState } from 'react';
import { Download, Share, SquarePlus, X, Zap, Bell, Smartphone } from 'lucide-react';

// Invite à installer Yawilink sur l'écran d'accueil, dès la première visite.
// Une fois installée, l'application s'ouvre en plein écran, sans la barre du navigateur.
// - Android / Chrome / Edge : bouton « Installer » (fenêtre officielle du téléphone)
// - iPhone / iPad (Safari) : explication en 2 gestes (Partager → Sur l'écran d'accueil)
const CLE = 'yawilink-installation-refusee';
const ATTENTE_JOURS = 5;

function dejaInstallee() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function surIphone() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export default function InstallerApp() {
  const [evenement, setEvenement] = useState(null);
  const [visible, setVisible] = useState(false);
  const [iphone, setIphone] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (dejaInstallee()) return undefined;
    const refus = Number(localStorage.getItem(CLE) || 0);
    if (refus && Date.now() - refus < ATTENTE_JOURS * 86400000) return undefined;

    const surPrompt = (e) => { e.preventDefault(); setEvenement(e); setTimeout(() => setVisible(true), 2500); };
    window.addEventListener('beforeinstallprompt', surPrompt);
    let minuteur;
    if (surIphone()) { setIphone(true); minuteur = setTimeout(() => setVisible(true), 3500); }
    const installee = () => setVisible(false);
    window.addEventListener('appinstalled', installee);
    return () => { window.removeEventListener('beforeinstallprompt', surPrompt); window.removeEventListener('appinstalled', installee); clearTimeout(minuteur); };
  }, []);

  function plusTard() {
    localStorage.setItem(CLE, String(Date.now()));
    setVisible(false);
  }

  async function installer() {
    if (!evenement) return;
    evenement.prompt();
    const { outcome } = await evenement.userChoice;
    if (outcome !== 'accepted') localStorage.setItem(CLE, String(Date.now()));
    setEvenement(null);
    setVisible(false);
  }

  if (!visible || (!evenement && !iphone)) return null;

  return (
    <div className="voile" onClick={plusTard}>
      <div className="panneau-appel installer" role="dialog" aria-modal="true" aria-label="Installer Yawilink" onClick={(e) => e.stopPropagation()}>
        <button className="papillon-x" onClick={plusTard} aria-label="Fermer"><X size={22} /></button>
        <img src="/icone-192.png" alt="" width={72} height={72} style={{ alignSelf: 'center', borderRadius: 18, boxShadow: 'var(--ombre-2)' }} />
        <h2 style={{ fontSize: 20 }}>Installez l'application Yawilink</h2>
        <p className="sous" style={{ fontSize: 14.5 }}>Gratuite et légère. Elle s'ouvre en plein écran, comme une vraie application, depuis votre écran d'accueil.</p>
        <ul className="installer-atouts">
          <li><Zap size={17} /> S'ouvre en un geste, même avec une connexion faible</li>
          <li><Bell size={17} /> Suivez votre prestataire et vos devis en direct</li>
          <li><Smartphone size={17} /> Pas besoin de Play Store, rien à télécharger</li>
        </ul>
        {evenement ? (
          <button className="btn btn-vert" onClick={installer}><Download size={20} /> Installer maintenant</button>
        ) : (
          <ol className="installer-etapes">
            <li><span>1</span> Touchez <b className="titre-icone" style={{ display: 'inline-flex' }}><Share size={17} /> Partager</b> en bas de Safari</li>
            <li><span>2</span> Choisissez <b className="titre-icone" style={{ display: 'inline-flex' }}><SquarePlus size={17} /> Sur l'écran d'accueil</b></li>
          </ol>
        )}
        <button className="btn btn-blanc btn-petit" onClick={plusTard}>Plus tard</button>
      </div>
    </div>
  );
}
