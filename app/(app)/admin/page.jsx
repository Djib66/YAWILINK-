'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Aujourdhui from './Aujourdhui';
import Demandes from './Demandes';
import Prestataires from './Prestataires';
import Clients from './Clients';
import Chiffres from './Chiffres';
import { BarChart3, HardHat, Home, Inbox, LogOut, Users } from 'lucide-react';

// Administration : 5 onglets, comme une application de téléphone
//   Aujourd'hui · Demandes · Prestataires · Clients · Chiffres
export default function Admin() {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [refus, setRefus] = useState(null); // compte connecté sans droits d'administration
  const [onglet, setOnglet] = useState('aujourdhui');
  const [filtreDemandes, setFiltreDemandes] = useState('a_traiter');
  const [filtrePresta, setFiltrePresta] = useState('tous');
  const [prestaOuvert, setPrestaOuvert] = useState(null);
  const [aVerifier, setAVerifier] = useState(0);
  const [compteurs, setCompteurs] = useState({ nouvelles: 0, missions: 0, plaintes: 0 });
  const setCompteur = (cle, n) => setCompteurs((c) => (c[cle] === n ? c : { ...c, [cle]: n }));

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      // Pas connecté (ou simple client) : page de connexion
      if (!u || u.is_anonymous) { router.replace('/connexion'); return; }
      const { data: a } = await supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle();
      if (!a) { setRefus(u); return; }
      setOk(true);
      const { count } = await supabase.from('prestataires').select('id', { count: 'exact', head: true }).eq('statut', 'en_attente');
      setAVerifier(count || 0);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (refus) {
    return (
      <div className="pile" style={{ gap: 14 }}>
        <span className="surtitre">Administration Yawilink</span>
        <h1>Ce compte n'a pas accès à l'administration</h1>
        <p className="sous">Vous êtes connecté avec <b>{refus.email}</b>. Pour lui donner l'accès, dans Supabase › SQL Editor :</p>
        <pre className="carte" style={{ whiteSpace: 'pre-wrap', fontSize: 13, margin: 0 }}>{`insert into public.admins (user_id)\nselect id from auth.users where email = '${refus.email}';`}</pre>
        <p className="petit">Puis rechargez cette page.</p>
        <button className="btn btn-blanc" onClick={async () => { await supabase.auth.signOut(); router.replace('/connexion'); }}>Se connecter avec un autre compte</button>
      </div>
    );
  }
  if (!ok) return <p className="vide">Chargement…</p>;

  // Aller vers un onglet, avec un filtre (« demandes » : a_traiter, en_cours, plaintes, toutes, anciennes)
  const aller = (o, filtre) => {
    if (o === 'prestataires') { setFiltrePresta(filtre || 'tous'); setPrestaOuvert(null); }
    if (o === 'demandes' && filtre) setFiltreDemandes(filtre);
    setOnglet(o);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };
  const ouvrirPresta = (id) => { setPrestaOuvert(id); setOnglet('prestataires'); window.scrollTo({ top: 0 }); };
  const nbDemandes = compteurs.nouvelles + compteurs.missions + compteurs.plaintes;

  const ONGLETS = [
    ['aujourdhui', "Aujourd'hui", <Home key="a" />, 0],
    ['demandes', 'Demandes', <Inbox key="d" />, nbDemandes],
    ['prestataires', 'Prestataires', <HardHat key="p" />, aVerifier],
    ['clients', 'Clients', <Users key="c" />, 0],
    ['chiffres', 'Chiffres', <BarChart3 key="s" />, 0],
  ];

  return (
    <div className="adm">
      <nav className="adm-menu" aria-label="Administration">
        {ONGLETS.map(([id, nom, ico, n]) => (
          <button key={id} className={onglet === id ? 'on' : ''} aria-current={onglet === id ? 'page' : undefined} onClick={() => aller(id)}>
            <span className="adm-ico">{ico}{n > 0 && <i className="adm-nb">{n > 99 ? '99+' : n}</i>}</span>
            <span>{nom}</span>
          </button>
        ))}
        <button className="adm-quitter" onClick={async () => { await supabase.auth.signOut(); router.replace('/'); }}>
          <span className="adm-ico"><LogOut /></span><span>Se déconnecter</span>
        </button>
      </nav>
      <div className="adm-contenu">
        {onglet === 'aujourdhui' && <Aujourdhui aller={aller} ouvrirPresta={ouvrirPresta} />}
        {/* Toujours monté : compteurs, bulles et temps réel continuent sur les autres onglets */}
        <div style={{ display: onglet === 'demandes' ? 'contents' : 'none' }}>
          <Demandes filtre={filtreDemandes} setFiltre={setFiltreDemandes} compteurs={compteurs} setCompteur={setCompteur} />
        </div>
        {onglet === 'prestataires' && <Prestataires filtreInitial={filtrePresta} ouvrirId={prestaOuvert} />}
        {onglet === 'clients' && <Clients />}
        {onglet === 'chiffres' && <Chiffres />}
      </div>
    </div>
  );
}
