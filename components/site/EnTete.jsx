'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { Menu, Fermer } from '@/components/site/Icones';
import { Fleche, Telephone } from '@/components/Icones';
import { lienAppel, TELEPHONE_YAWILINK } from '@/lib/config';

export const NAVIGATION = [
  { href: '/services', nom: 'Services' },
  { href: '/comment-ca-marche', nom: 'Comment ça marche' },
  { href: '/devenir-prestataire', nom: 'Devenir prestataire' },
  { href: '/a-propos', nom: 'À propos' },
  { href: '/contact', nom: 'Contact' },
];

// En-tête du site : transparent en haut de page, blanc dès qu'on défile ; menu plein écran sur mobile
export default function EnTete() {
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
          {NAVIGATION.map((n) => (
            <Link key={n.href} href={n.href} className={chemin === n.href ? 'actif' : ''}>{n.nom}</Link>
          ))}
        </nav>
        <div className="s-entete-actions">
          <Link href="/pro/connexion?mode=connexion" className="s-lien-discret">Espace prestataire</Link>
          <a href={lienAppel()} className="s-btn s-btn-vert s-btn-petit s-entete-appel"><Telephone taille={16} /> <span>Appeler<span className="s-court"> 24h/24</span></span></a>
          <button className="s-burger" onClick={() => setOuvert((o) => !o)} aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={ouvert}>
            {ouvert ? <Fermer taille={24} /> : <Menu taille={24} />}
          </button>
        </div>
      </div>
      {ouvert && (
        <div className="s-mobile">
          <nav aria-label="Navigation mobile">
            <Link href="/">Accueil <Fleche taille={18} /></Link>
            {NAVIGATION.map((n) => (
              <Link key={n.href} href={n.href}>{n.nom} <Fleche taille={18} /></Link>
            ))}
            <Link href="/mes-demandes">Suivre ma demande <Fleche taille={18} /></Link>
          </nav>
          <div className="s-mobile-actions">
            <a href={lienAppel()} className="s-btn s-btn-vert"><Telephone taille={18} /> Appeler 24h/24</a>
            <Link href="/app" className="s-btn s-btn-blanc">Faire une demande en ligne</Link>
            <Link href="/pro/connexion?mode=connexion" className="s-btn s-btn-contour">Espace prestataire</Link>
            <p className="s-mobile-info">Centre d'appel ouvert jour et nuit, 7j/7 · {TELEPHONE_YAWILINK}</p>
          </div>
        </div>
      )}
    </header>
  );
}
