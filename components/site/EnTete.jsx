'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { Menu, Fermer } from '@/components/site/Icones';
import { Fleche } from '@/components/Icones';
import { traduire } from '@/lib/traductions';
import ChoixLangue from '@/components/site/ChoixLangue';
import BoutonsAffichage from '@/components/Affichage';
import { useT } from '@/lib/affichage';

export const NAVIGATION = [
  { href: '/services', cle: 'nav_services' },
  { href: '/comment-ca-marche', cle: 'nav_comment' },
  { href: '/devenir-prestataire', cle: 'nav_devenir' },
  { href: '/a-propos', cle: 'nav_apropos', mobile: true },
  { href: '/contact', cle: 'nav_contact', mobile: true },
];

// En-tête du site : transparent en haut de page, blanc dès qu'on défile ; menu plein écran sur mobile
export default function EnTete({ langue = 'fr' }) {
  const tr = useT();
  const t = (cle) => tr(traduire(cle, langue));
  const chemin = usePathname();
  const [defile, setDefile] = useState(false);
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    const maj = () => setDefile(window.scrollY > 8);
    maj();
    window.addEventListener('scroll', maj, { passive: true });
    return () => window.removeEventListener('scroll', maj);
  }, []);
  useEffect(() => { setOuvert(false); }, [chemin]);
  useEffect(() => {
    document.body.style.overflow = ouvert ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [ouvert]);

  return (
    <header className={`s-entete ${defile || ouvert ? 'defile' : ''} ${ouvert ? 'ouvert' : ''}`}>
      <div className="s-entete-int">
        <Logo taille={26} />
        <nav className="s-nav" aria-label="Navigation principale">
          {NAVIGATION.filter((n) => !n.mobile).map((n) => (
            <Link key={n.href} href={n.href} className={chemin === n.href ? 'actif' : ''}>{t(n.cle)}</Link>
          ))}
        </nav>
        <div className="s-entete-actions">
          <ChoixLangue langue={langue} />
          <BoutonsAffichage />
          <Link href="/connexion" className="s-lien-discret">{tr('Se connecter')}</Link>
          <Link href="/connexion?mode=inscription" className="s-btn s-btn-vert s-btn-petit s-entete-appel">{tr('Créer un compte')}</Link>
          <button className="s-burger" onClick={() => setOuvert((o) => !o)} aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={ouvert}>
            {ouvert ? <Fermer taille={24} /> : <Menu taille={24} />}
          </button>
        </div>
      </div>
      {ouvert && (
        <div className="s-mobile">
          <nav aria-label="Navigation mobile">
            <Link href="/">{t('nav_accueil')} <Fleche taille={18} /></Link>
            {NAVIGATION.map((n) => (
              <Link key={n.href} href={n.href}>{t(n.cle)} <Fleche taille={18} /></Link>
            ))}
            <Link href="/mes-demandes">{t('nav_suivre')} <Fleche taille={18} /></Link>
          </nav>
          <div className="s-mobile-actions">
            <Link href="/connexion?mode=inscription" className="s-btn s-btn-vert">{tr('Créer un compte')}</Link>
            <Link href="/connexion" className="s-btn s-btn-blanc">{tr('Se connecter')}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
