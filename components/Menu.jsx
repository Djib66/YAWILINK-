'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { desactiverPush } from '@/lib/push';
import { supabase, initiales } from '@/lib/supabase';
import { ouvrirAppel } from '@/components/Appel';
import { BadgeCertifie } from '@/components/Badges';
import { T } from '@/lib/affichage';
import {
  Menu as MenuIco, BriefcaseBusiness, CircleHelp, CircleUserRound, ClipboardList, Gauge, LogIn, LogOut, Search, ShieldCheck, Sparkles, Store, UserPlus, X,
} from 'lucide-react';

// Menu ☰ : son contenu dépend du compte.
//  - équipe Yawilink : bascule Administration / Application, puis les liens du mode choisi
//  - prestataire : ses missions, son profil et ses services
//  - client : rechercher, demander à Yawilink, ses demandes
//  - visiteur : rechercher, se connecter, créer un compte
export default function Menu({ espace }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [session, setSession] = useState(null);
  const [compte, setCompte] = useState(null); // { admin, presta, nom, certifie }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const u = session?.user;
    if (!u || u.is_anonymous) { setCompte(null); return; }
    (async () => {
      const [{ data: a }, { data: p }, { data: pr }] = await Promise.all([
        supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle(),
        supabase.from('prestataires').select('nom, certifie').eq('user_id', u.id).maybeSingle(),
        supabase.from('profils').select('nom, certifie').eq('user_id', u.id).maybeSingle(),
      ]);
      setCompte({
        admin: !!a,
        presta: !!p,
        nom: p?.nom || pr?.nom || u.user_metadata?.nom || 'Mon compte',
        certifie: !!(p?.certifie || pr?.certifie),
      });
    })();
  }, [session]);

  useEffect(() => {
    if (!ouvert) return undefined;
    const echap = (e) => e.key === 'Escape' && setOuvert(false);
    document.addEventListener('keydown', echap);
    return () => document.removeEventListener('keydown', echap);
  }, [ouvert]);

  const fermer = () => setOuvert(false);
  const Lien = ({ href, icone, children, sous, ici }) => (
    <Link href={href} className={`menu-lien ${ici ? 'ici' : ''}`} onClick={fermer}>
      <span aria-hidden>{icone}</span>
      <span className="menu-lien-txt"><T>{children}</T>{sous && <small><T>{sous}</T></small>}</span>
    </Link>
  );
  const Aide = () => <button className="menu-lien" onClick={() => { fermer(); ouvrirAppel(); }}><span aria-hidden><CircleHelp size={18} /></span><T>Aide et contact</T></button>;
  const deconnexion = async () => { fermer(); await desactiverPush().catch(() => {}); await supabase.auth.signOut(); router.push('/app'); };
  const modeAdmin = espace === 'admin';

  return (
    <>
      <button className="bouton-menu" onClick={() => setOuvert(true)} aria-label="Menu" aria-expanded={ouvert}><MenuIco size={20} /></button>
      {ouvert && createPortal(
        <div className="voile voile-menu" onClick={fermer}>
          <nav className="tiroir" aria-label="Menu Yawilink" onClick={(e) => e.stopPropagation()}>
            <div className="entete">
              <b style={{ fontFamily: 'var(--titre)', fontSize: 18 }}><T>Menu</T></b>
              <button className="papillon-x" style={{ position: 'static' }} onClick={fermer} aria-label="Fermer"><X size={22} /></button>
            </div>

            {compte && (
              <div className="menu-compte">
                <span className="avatar">{initiales(compte.nom)}</span>
                <span>
                  <b>{compte.nom}{compte.certifie && <BadgeCertifie taille={16} />}</b>
                  <small><T>{compte.admin ? 'Équipe Yawilink' : compte.presta ? 'Prestataire' : 'Client'}</T></small>
                </span>
              </div>
            )}

            {compte?.admin && (
              <div className="bascule" role="tablist" aria-label="Mode">
                <Link href="/admin" role="tab" aria-selected={modeAdmin} className={modeAdmin ? 'on' : ''} onClick={fermer}><Gauge size={16} /> <T>Administration</T></Link>
                <Link href={compte.presta ? '/pro' : '/app'} role="tab" aria-selected={!modeAdmin} className={!modeAdmin ? 'on' : ''} onClick={fermer}><Store size={16} /> <T>Application</T></Link>
              </div>
            )}

            {compte?.admin && modeAdmin ? (
              <div className="menu-groupe">
                <Lien href="/admin" icone={<Gauge size={18} />} ici>Tableau de bord</Lien>
                <button className="menu-lien" onClick={deconnexion}><span aria-hidden><LogOut size={18} /></span><T>Se déconnecter</T></button>
              </div>
            ) : (
              <>
                {compte?.presta && (
                  <div className="menu-groupe">
                    <Lien href="/pro" icone={<BriefcaseBusiness size={18} />} ici={espace === 'pro'}><T>Mes missions</T></Lien>
                    <Lien href="/pro/profil" icone={<CircleUserRound size={18} />}><T>Mon profil et mes services</T></Lien>
                  </div>
                )}
                <div className="menu-groupe">
                  <Lien href="/prestataires" icone={<Search size={18} />} sous="Tous les prestataires et leurs services">Rechercher un service</Lien>
                  <Lien href="/app" icone={<Sparkles size={18} />} sous="Décrivez votre besoin, on trouve le bon prestataire" ici={espace === 'client' && !compte?.presta}><T>Demander à Yawilink</T></Lien>
                  {compte && <Lien href="/mes-demandes" icone={<ClipboardList size={18} />}><T>Mes demandes</T></Lien>}
                  {compte && !compte.presta && <Lien href="/pro/inscription" icone={<BriefcaseBusiness size={18} />} sous="Proposez vos services sur Yawilink">Devenir prestataire</Lien>}
                  <Aide />
                </div>
                {compte ? (
                  <div className="menu-groupe">
                    <Lien href="/mon-profil" icone={<CircleUserRound size={18} />}><T>Mon profil</T></Lien>
                    <Lien href="/confidentialite-donnees" icone={<ShieldCheck size={18} />}><T>Confidentialité et données</T></Lien>
                    <button className="menu-lien" onClick={deconnexion}><span aria-hidden><LogOut size={18} /></span><T>Se déconnecter</T></button>
                  </div>
                ) : (
                  <div className="menu-actions">
                    <Link href="/connexion" className="btn btn-vert" onClick={fermer}><LogIn size={18} /> <T>Se connecter</T></Link>
                    <Link href="/connexion?mode=inscription" className="btn btn-blanc" onClick={fermer}><UserPlus size={18} /> <T>Créer un compte</T></Link>
                  </div>
                )}
              </>
            )}
          </nav>
        </div>,
        document.body, // hors de l'en-tête (son flou enfermerait le menu)
      )}
    </>
  );
}
