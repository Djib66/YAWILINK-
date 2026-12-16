'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, initiales } from '@/lib/supabase';
import { ouvrirAppel } from '@/components/Appel';
import {
  Menu as MenuIco, BriefcaseBusiness, CircleUserRound, ClipboardList, FileText, Gauge, House, LogIn, LogOut, PenLine, Phone, Search, Smartphone, X,
} from 'lucide-react';

// Menu ☰ : son contenu dépend du compte connecté
//  - équipe Yawilink (admin) : l'administration, rien d'autre d'inutile
//  - prestataire : ses missions et son profil
//  - client ou visiteur : chercher, demander, suivre ; se connecter ou devenir prestataire
export default function Menu({ espace }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('visiteur'); // visiteur | admin | prestataire
  const [nom, setNom] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const u = session?.user;
    if (!u || u.is_anonymous) { setRole('visiteur'); setNom(''); return; }
    (async () => {
      const [{ data: a }, { data: p }] = await Promise.all([
        supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle(),
        supabase.from('prestataires').select('nom').eq('user_id', u.id).maybeSingle(),
      ]);
      setRole(a ? 'admin' : p ? 'prestataire' : 'visiteur');
      setNom(p?.nom || u.email || '');
    })();
  }, [session]);

  useEffect(() => {
    if (!ouvert) return undefined;
    const echap = (e) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [ouvert]);

  const fermer = () => setOuvert(false);
  const Lien = ({ href, icone, children, ici }) => (
    <Link href={href} className={`menu-lien ${ici ? 'ici' : ''}`} onClick={fermer}><span aria-hidden>{icone}</span>{children}</Link>
  );
  const deconnexion = async () => { fermer(); await supabase.auth.signOut(); router.push('/app'); };
  const ROLES = { admin: 'Équipe Yawilink · administrateur', prestataire: 'Prestataire', visiteur: '' };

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

            {role !== 'visiteur' && (
              <div className="menu-compte">
                <span className="avatar">{initiales(nom)}</span>
                <span><b>{nom}</b><small>{ROLES[role]}</small></span>
              </div>
            )}

            {role === 'admin' && (
              <div className="menu-groupe">
                <Lien href="/admin" icone={<Gauge size={18} />} ici={espace === 'admin'}>Administration</Lien>
                <Lien href="/app" icone={<Smartphone size={18} />} ici={espace === 'client'}>Voir l'application côté client</Lien>
                <button className="menu-lien" onClick={deconnexion}><span aria-hidden><LogOut size={18} /></span>Se déconnecter</button>
              </div>
            )}

            {role === 'prestataire' && (
              <div className="menu-groupe">
                <Lien href="/pro" icone={<BriefcaseBusiness size={18} />} ici={espace === 'pro'}>Mes missions</Lien>
                <Lien href="/pro/profil" icone={<CircleUserRound size={18} />}>Mon profil et mes services</Lien>
                <button className="menu-lien" onClick={() => { fermer(); ouvrirAppel(); }}><span aria-hidden><Phone size={18} /></span>Contacter Yawilink</button>
                <button className="menu-lien" onClick={deconnexion}><span aria-hidden><LogOut size={18} /></span>Se déconnecter</button>
              </div>
            )}

            {role === 'visiteur' && (
              <>
                <div className="menu-groupe">
                  <Lien href="/prestataires" icone={<Search size={18} />}>Trouver un prestataire</Lien>
                  <Lien href="/app" icone={<House size={18} />} ici={espace === 'client'}>Faire une demande</Lien>
                  <Lien href="/mes-demandes" icone={<ClipboardList size={18} />}>Mes demandes</Lien>
                  <button className="menu-lien" onClick={() => { fermer(); ouvrirAppel(); }}><span aria-hidden><Phone size={18} /></span>Contacter Yawilink</button>
                </div>
                <div className="menu-groupe">
                  <Lien href="/pro/connexion?mode=connexion" icone={<LogIn size={18} />}>Se connecter</Lien>
                  <Lien href="/pro/connexion" icone={<PenLine size={18} />}>Proposer mes services (devenir prestataire)</Lien>
                </div>
                <div className="menu-pied">
                  <Link href="/" onClick={fermer}>Le site Yawilink</Link>
                  <Link href="/conditions" onClick={fermer}><FileText size={13} /> Conditions</Link>
                  <Link href="/confidentialite" onClick={fermer}>Confidentialité</Link>
                </div>
              </>
            )}
          </nav>
        </div>,
        document.body, // hors de l'en-tête (son flou enfermerait le menu)
      )}
    </>
  );
}
