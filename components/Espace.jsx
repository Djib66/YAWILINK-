'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import Cloche from '@/components/Cloche';
import Menu from '@/components/Menu';
import PanneauAppel, { ouvrirAppel } from '@/components/Appel';
import SignalPresence from '@/components/SignalPresence';
import { BriefcaseBusiness, CircleUserRound, ClipboardList, House, Phone } from 'lucide-react';

// Trois espaces bien séparés :
//  - client (accueil, services, « Mes demandes »)        → en-tête clair, onglets en bas
//  - prestataire (/pro…)                                  → en-tête vert foncé « Espace prestataire »
//  - back-office Yawilink (/admin)                        → en-tête noir « Back-office »
export function espaceDe(chemin) {
  if (chemin.startsWith('/admin')) return 'admin';
  if (chemin.startsWith('/pro')) return 'pro';
  return 'client';
}

const ONGLETS = {
  client: [
    { href: '/app', icone: <House />, nom: 'Accueil', actif: (c) => c === '/app' || c.startsWith('/service') },
    { href: '/mes-demandes', icone: <ClipboardList />, nom: 'Mes demandes', actif: (c) => c.startsWith('/mes-demandes') },
    { href: 'appel', icone: <Phone />, nom: 'Appeler 24h/24' },
  ],
  pro: [
    { href: '/pro', icone: <BriefcaseBusiness />, nom: 'Mes missions', actif: (c) => c === '/pro' || c.startsWith('/pro/mission') },
    { href: '/pro/profil', icone: <CircleUserRound />, nom: 'Mon profil', actif: (c) => c.startsWith('/pro/profil') },
    { href: 'appel', icone: <Phone />, nom: 'Appeler Yawilink' },
  ],
};

export default function Espace({ children }) {
  const chemin = usePathname() || '/';
  const espace = espaceDe(chemin);
  // Pas d'onglets sur la connexion / l'inscription des prestataires
  const onglets = espace === 'pro' && /^\/pro\/(connexion|inscription)/.test(chemin) ? null : ONGLETS[espace];

  return (
    <div className={`espace espace-${espace} ${onglets ? 'avec-onglets' : ''}`}>
      <header className="barre">
        <div className="barre-int" style={{ maxWidth: espace === 'admin' ? 1160 : 520 }}>
          <div className="ligne" style={{ gap: 8 }}>
            <Menu espace={espace} />
            <Logo taille={22} sombre={espace !== 'client'} lien={espace === 'client' ? '/app' : `/${espace}`} />
            {espace === 'pro' && <span className="pastille-espace">Espace prestataire</span>}
            {espace === 'admin' && <span className="pastille-espace">Back-office</span>}
          </div>
          <Cloche />
        </div>
      </header>
      <main className="page" style={espace === 'admin' ? { maxWidth: 1160 } : undefined}>
        {children}
        {/* Tout en bas du site */}
        {espace !== 'admin' && (
          <footer className="pied-app">
            <span>© {new Date().getFullYear()} Yawilink</span>
            <Link href="/admin/connexion">Connexion équipe</Link>
          </footer>
        )}
      </main>
      {onglets && (
        <nav className="barre-onglets" aria-label={espace === 'pro' ? 'Espace prestataire' : 'Espace client'}>
          {onglets.map((o) => (o.href === 'appel'
            ? <button key={o.nom} type="button" onClick={() => ouvrirAppel()} className="onglet-bas"><span aria-hidden>{o.icone}</span>{o.nom}</button>
            : <Link key={o.nom} href={o.href} className={`onglet-bas ${o.actif(chemin) ? 'on' : ''}`}><span aria-hidden>{o.icone}</span>{o.nom}</Link>))}
        </nav>
      )}
      {espace === 'pro' && <SignalPresence />}
      <PanneauAppel />
    </div>
  );
}
