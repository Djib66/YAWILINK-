import Link from 'next/link';
import Logo from '@/components/Logo';

export function EnTeteSite() {
  return (
    <header className="barre">
      <div className="barre-int">
        <Logo />
        <nav>
          <span className="liens">
            <a href="/decouvrir#services">Services</a>
            <a href="/decouvrir#comment">Comment ça marche</a>
            <a href="/decouvrir#pro">Devenir prestataire</a>
            <a href="/decouvrir#faq">Questions</a>
          </span>
          <Link href="/" className="btn btn-vert btn-petit btn-auto">Trouver un pro</Link>
        </nav>
      </div>
    </header>
  );
}

export function EnTeteApp() {
  return (
    <header className="barre">
      <div className="barre-int" style={{ maxWidth: 520 }}>
        <Logo taille={22} />
        <Link href="/pro/connexion" style={{ fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>Espace pro</Link>
      </div>
    </header>
  );
}

export function PiedDePage() {
  return (
    <footer className="pied">
      <div className="pied-int">
        <div className="pile" style={{ gap: 14 }}>
          <Logo sombre />
          <p style={{ fontSize: 14, maxWidth: 320 }}>Le bon pro, tout près. Des artisans vérifiés à Conakry, contactés directement sur WhatsApp.</p>
        </div>
        <div>
          <h4>Services</h4>
          <Link href="/service/mecanique">Mécanique</Link>
          <Link href="/service/electricite">Électricité</Link>
          <Link href="/service/plomberie">Plomberie</Link>
          <Link href="/service/climatisation">Climatisation</Link>
        </div>
        <div>
          <h4>Prestataires</h4>
          <Link href="/pro/connexion">Devenir prestataire</Link>
          <Link href="/pro/connexion">Espace pro</Link>
          <a href="/decouvrir#faq">Questions fréquentes</a>
          <Link href="/decouvrir">Découvrir Yawilink</Link>
        </div>
        <div>
          <h4>Yawilink</h4>
          <Link href="/conditions">Conditions d'utilisation</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
        </div>
      </div>
      <div className="pied-bas">
        <span>© {new Date().getFullYear()} Yawilink · Conakry, Guinée</span>
        <span>Fait en Guinée, pour la Guinée.</span>
      </div>
    </footer>
  );
}
