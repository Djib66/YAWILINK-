'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ouvrirAppel } from '@/components/Appel';

const NOMS = { client: 'Espace client', pro: 'Espace prestataire', admin: 'Back-office Yawilink' };

// Menu « ⋮ » en haut à gauche : les 3 espaces (client, prestataire, back-office) et tout le reste
export default function Menu({ espace }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!ouvert) return undefined;
    const echap = (e) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [ouvert]);

  const connecte = session && !session.user.is_anonymous; // prestataire ou équipe (le client n'a pas de compte à créer)
  const fermer = () => setOuvert(false);
  const Lien = ({ href, icone, children, ici }) => (
    <Link href={href} className={`menu-lien ${ici ? 'ici' : ''}`} onClick={fermer}><span aria-hidden>{icone}</span>{children}</Link>
  );

  return (
    <>
      <button className="bouton-menu" onClick={() => setOuvert(true)} aria-label="Menu" aria-expanded={ouvert}>⋮</button>
      {ouvert && createPortal(
        <div className="voile voile-menu" onClick={fermer}>
          <nav className="tiroir" aria-label="Menu Yawilink" onClick={(e) => e.stopPropagation()}>
            <div className="entete">
              <b style={{ fontFamily: 'var(--titre)', fontSize: 18 }}>Menu</b>
              <button className="papillon-x" style={{ position: 'static' }} onClick={fermer} aria-label="Fermer">×</button>
            </div>
            <span className="petit">Vous êtes ici : <b>{NOMS[espace]}</b></span>

            <div className="menu-groupe">
              <span className="menu-titre">👤 Client</span>
              <Lien href="/" icone="🏠" ici={espace === 'client'}>Accueil · trouver un pro</Lien>
              <Lien href="/mes-demandes" icone="📋">Mes demandes</Lien>
              <button className="menu-lien" onClick={() => { fermer(); ouvrirAppel(); }}><span aria-hidden>📞</span>Appeler Yawilink 24h/24</button>
              <span className="menu-note">Pas de compte à créer : vos demandes restent sur ce téléphone.</span>
            </div>

            <div className="menu-groupe">
              <span className="menu-titre">🧰 Prestataire</span>
              <Lien href="/pro/connexion?mode=connexion" icone="🔑" ici={espace === 'pro'}>Se connecter en tant que prestataire</Lien>
              <Lien href="/pro/connexion" icone="✍️">Devenir prestataire (créer mon compte)</Lien>
              {connecte && <Lien href="/pro" icone="🗂">Mes missions</Lien>}
            </div>

            <div className="menu-groupe">
              <span className="menu-titre">🏢 Équipe Yawilink</span>
              <Lien href="/admin" icone="📊" ici={espace === 'admin'}>Back-office (connexion équipe)</Lien>
            </div>

            <div className="menu-groupe">
              <Lien href="/decouvrir" icone="ℹ️">Découvrir Yawilink</Lien>
              <Lien href="/conditions" icone="📄">Conditions d'utilisation</Lien>
              <Lien href="/confidentialite" icone="🔒">Confidentialité</Lien>
              {connecte && (
                <button className="menu-lien" onClick={async () => { fermer(); await supabase.auth.signOut(); router.push('/'); }}>
                  <span aria-hidden>↩</span>Se déconnecter ({session.user.email})
                </button>
              )}
            </div>
          </nav>
        </div>,
        document.body, // hors de l'en-tête (son flou enfermerait le menu)
      )}
    </>
  );
}
