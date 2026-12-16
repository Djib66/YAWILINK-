'use client';
import { useEffect, useState } from 'react';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { Check, Copy, Phone, X } from 'lucide-react';
import { T } from '@/lib/affichage';

// Ouvre le panneau d'appel (bouton « Appeler » des onglets, menu…)
export function ouvrirAppel(numero = TELEPHONE_YAWILINK, titre = 'Yawilink 24h/24') {
  window.dispatchEvent(new CustomEvent('yawilink:appel', { detail: { numero, titre } }));
}

const chiffres = (n) => String(n).replace(/[^\d+]/g, '');
// Numéro pas encore réglé dans .env.local (NEXT_PUBLIC_TELEPHONE_YAWILINK)
const nonConfigure = (n) => !/^\+?\d{8,15}$/.test(chiffres(n)) || /^\+?2240+$/.test(chiffres(n));
// Ordinateur : un lien « tel: » n'ouvre rien, on affiche donc le numéro
const surOrdinateur = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches && !('ontouchstart' in window);

// Panneau qui affiche le numéro, avec « Appeler maintenant » et « Copier le numéro »
export default function PanneauAppel() {
  const [appel, setAppel] = useState(null);
  const [copie, setCopie] = useState(false);

  useEffect(() => {
    const ouvrir = (e) => { setCopie(false); setAppel(e.detail); };
    // Sur ordinateur (ou numéro non réglé), tout lien « tel: » ouvre ce panneau au lieu de ne rien faire
    const clic = (e) => {
      const a = e.target.closest?.('a[href^="tel:"]');
      if (!a || a.hasAttribute('data-direct')) return;
      const numero = decodeURIComponent(a.getAttribute('href').slice(4));
      if (!surOrdinateur() && !nonConfigure(numero)) return; // téléphone : l'appel part directement
      e.preventDefault();
      const yawilink = chiffres(numero) === chiffres(TELEPHONE_YAWILINK);
      ouvrir({ detail: { numero: yawilink ? TELEPHONE_YAWILINK : numero, titre: yawilink ? 'Yawilink 24h/24' : 'Appeler ce numéro' } });
    };
    window.addEventListener('yawilink:appel', ouvrir);
    document.addEventListener('click', clic, true);
    return () => { window.removeEventListener('yawilink:appel', ouvrir); document.removeEventListener('click', clic, true); };
  }, []);

  useEffect(() => {
    if (!appel) return undefined;
    const echap = (e) => e.key === 'Escape' && setAppel(null);
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [appel]);

  if (!appel) return null;
  const pasPret = nonConfigure(appel.numero);

  async function copier() {
    try { await navigator.clipboard.writeText(chiffres(appel.numero)); setCopie(true); } catch { /* navigateur sans presse-papiers */ }
  }

  return (
    <div className="voile" onClick={() => setAppel(null)}>
      <div className="panneau-appel" role="dialog" aria-modal="true" aria-label={appel.titre} onClick={(e) => e.stopPropagation()}>
        <button className="papillon-x" onClick={() => setAppel(null)} aria-label="Fermer"><X size={22} /></button>
        <span className="option-icone" style={{ alignSelf: 'center', width: 64, height: 64, borderRadius: 20, background: 'var(--vert-clair)', color: 'var(--vert)' }} aria-hidden><Phone size={30} /></span>
        <h2>{appel.titre}</h2>
        <a href={lienAppel(appel.numero)} className="numero-appel" data-direct>{appel.numero}</a>
        {pasPret
          ? <div className="erreur" style={{ fontSize: 13.5 }}><T>Numéro pas encore réglé. Mettez le vrai numéro dans</T> <code><T>.env.local</T></code> : <code>NEXT_PUBLIC_TELEPHONE_YAWILINK=+224…</code><T>, puis relancez l'application.</T></div>
          : <a href={lienAppel(appel.numero)} className="btn btn-vert" data-direct><T>Appeler maintenant</T></a>}
        <button className="btn btn-blanc btn-petit" onClick={copier}>{copie ? <><Check size={18} /> <T>Numéro copié</T></> : <><Copy size={18} /> <T>Copier le numéro</T></>}</button>
        {surOrdinateur() && !pasPret && <p className="petit" style={{ textAlign: 'center' }}><T>Sur ordinateur, composez ce numéro depuis votre téléphone.</T></p>}
      </div>
    </div>
  );
}
