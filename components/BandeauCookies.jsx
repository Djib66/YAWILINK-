'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLangue } from '@/lib/affichage';

const CLE = 'yawilink-cookies-vu';

// Bandeau d'information, affiché une seule fois : aucun pistage, donc rien à accepter ou refuser
export default function BandeauCookies() {
  const en = useLangue() === 'en';
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    try { if (!localStorage.getItem(CLE)) setVisible(true); } catch { /* stockage indisponible : pas de bandeau */ }
  }, []);
  if (!visible) return null;
  const fermer = () => { try { localStorage.setItem(CLE, '1'); } catch { /* rien */ } setVisible(false); };
  return (
    <div className="bandeau-cookies" role="region" aria-label={en ? 'Cookies information' : 'Information sur les cookies'}>
      <span>
        {en
          ? 'Yawilink only stores what it needs to work: your login, your language and your theme. No advertising cookies, no tracking.'
          : 'Yawilink garde uniquement ce qui est nécessaire au fonctionnement : votre connexion, votre langue et votre thème. Aucun cookie publicitaire, aucun pistage.'}
      </span>
      <div className="actions">
        <Link href="/cookies" onClick={fermer}>{en ? 'Learn more' : 'En savoir plus'}</Link>
        <button type="button" onClick={fermer}>{en ? 'Got it' : "J'ai compris"}</button>
      </div>
    </div>
  );
}
