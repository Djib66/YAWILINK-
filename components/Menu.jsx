'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { ouvrirAppel } from '@/components/Appel';
import { Menu as MenuIco, BriefcaseBusiness, CircleUserRound, ClipboardList, FileText, House, Info, Lock, LogIn, LogOut, PenLine, Phone, ShieldCheck, UserRound, X } from 'lucide-react';

const NOMS = { client: 'Espace client', pro: 'Espace prestataire', admin: 'Espace admin' };

// Menu « ⋮ » en haut à gauche : client et prestataire (la connexion admin est tout en bas du site)
export default function Menu({ espace }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [session, setSession] = useState(null);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);

  // Compte de l'équipe Yawilink : « Administration » en premier dans le menu
  useEffect(() => {
    const u = session?.user;
    if (!u || u.is_anonymous) { setAdmin(false); return; }
    supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle().then(({ data }) => setAdmin(!!data));
  }, [session]);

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
      <button className="bouton-menu" onClick={() => setOuvert(true)} aria-label="Menu" aria-expanded={ouvert}><MenuIco size={20} /></button>
      {ouvert && createPortal(
        <div className="voile voile-menu" onClick={fermer}>
          <nav className="tiroir" aria-label="Menu Yawilink" onClick={(e) => e.stopPropagation()}>
            <div className="entete">
              <b style={{ fontFamily: 'var(--titre)', fontSize: 18 }}>Menu</b>
              <button className="papillon-x" style={{ position: 'static' }} onClick={fermer} aria-label="Fermer"><X size={22} /></button>
            </div>
            <span className="petit">Vous êtes ici : <b>{NOMS[espace]}</b></span>
            {admin && (
              <Link href="/admin" className={`menu-lien menu-admin ${espace === 'admin' ? 'ici' : ''}`} onClick={fermer}><span aria-hidden><ShieldCheck size={18} /></span>Administration</Link>
            )}

            <div className="menu-groupe">
              <span className="menu-titre"><UserRound size={14} /> Client</span>
              <Lien href="/app" icone={<House size={18} />} ici={espace === 'client'}>Faire une demande</Lien>
              <Lien href="/mes-demandes" icone={<ClipboardList size={18} />}>Mes demandes</Lien>
              <button className="menu-lien" onClick={() => { fermer(); ouvrirAppel(); }}><span aria-hidden><Phone size={18} /></span>Appeler Yawilink 24h/24</button>
              <span className="menu-note">Pas de compte à créer : vos demandes restent sur ce téléphone.</span>
            </div>

            <div className="menu-groupe">
              <span className="menu-titre"><BriefcaseBusiness size={14} /> Prestataire</span>
              <Lien href="/pro/connexion?mode=connexion" icone={<LogIn size={18} />} ici={espace === 'pro'}>Se connecter en tant que prestataire</Lien>
              <Lien href="/pro/connexion" icone={<PenLine size={18} />}>Devenir prestataire (créer mon compte)</Lien>
              {connecte && <Lien href="/pro" icone={<BriefcaseBusiness size={18} />}>Mes missions</Lien>}
              {connecte && <Lien href="/pro/profil" icone={<CircleUserRound size={18} />}>Mon profil public</Lien>}
            </div>


            <div className="menu-groupe">
              <Lien href="/" icone={<Info size={18} />}>Le site Yawilink</Lien>
              <Lien href="/conditions" icone={<FileText size={18} />}>Conditions d'utilisation</Lien>
              <Lien href="/confidentialite" icone={<Lock size={18} />}>Confidentialité</Lien>
              {connecte && (
                <button className="menu-lien" onClick={async () => { fermer(); await supabase.auth.signOut(); router.push('/'); }}>
                  <span aria-hidden><LogOut size={18} /></span>Se déconnecter ({session.user.email})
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
