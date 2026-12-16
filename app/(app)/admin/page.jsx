'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, lienWhatsApp, initiales } from '@/lib/supabase';
import Requetes from './Requetes';
import Direct from './Direct';
import Cockpit from './Cockpit';
import Prestataires from './Prestataires';
import Clients from './Clients';
import Visites from './Visites';
import { Archive, BarChart3, Gauge, HardHat, Inbox, LogOut, Map as MapIco, Radio, ShieldAlert, Users } from 'lucide-react';
import Carte, { Legende } from '@/components/Carte';

const LIBELLES = { nouvelle: 'Nouvelle', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };

export default function Admin() {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [refus, setRefus] = useState(null); // compte connecté sans droits back-office
  const [onglet, setOnglet] = useState('cockpit');
  const [filtrePresta, setFiltrePresta] = useState('tous');
  const [prestaOuvert, setPrestaOuvert] = useState(null);
  const [aTraiter, setATraiter] = useState(0);
  const [nouvelles, setNouvelles] = useState(0);
  const [dossiers, setDossiers] = useState([]);
  const [demandes, setDemandes] = useState([]);
  const [plaintes, setPlaintes] = useState([]);
  const [actifs, setActifs] = useState([]);

  async function charger() {
    const [d, dem, pl, act] = await Promise.all([
      supabase.from('prestataires')
        .select('id')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('demandes')
        .select('id, besoin, statut, created_at, prestataires(nom, metiers(nom))')
        .order('created_at', { ascending: false }).limit(100),
      supabase.from('plaintes')
        .select('id, message, traitee, created_at, demandes(besoin, client_telephone, prestataires(id, nom, statut)), requetes(description, client_telephone, prestataires(id, nom, statut))')
        .order('created_at', { ascending: false }),
      supabase.from('prestataires').select('id, nom, latitude, longitude, demo, metiers(nom)').eq('statut', 'valide'),
    ]);
    setDossiers(d.data || []);
    setDemandes(dem.data || []);
    // Réclamations des anciennes demandes directes et des missions : même affichage
    setPlaintes((pl.data || []).map((x) => ({ ...x, demandes: x.demandes || (x.requetes && { besoin: x.requetes.description, client_telephone: x.requetes.client_telephone, prestataires: x.requetes.prestataires }) })));
    setActifs(act.data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      // Pas connecté (ou simple client) : page de connexion de l'équipe
      if (!u || u.is_anonymous) { router.replace('/connexion'); return; }
      const { data: a } = await supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle();
      if (!a) { setRefus(u); return; }
      setOk(true);
      charger();
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function suspendre(prestaId) {
    if (!confirm('Suspendre ce prestataire ? Il ne sera plus visible.')) return;
    await supabase.from('prestataires').update({ statut: 'suspendu' }).eq('id', prestaId);
    charger();
  }

  async function supprimerExemples() {
    if (!confirm('Supprimer tous les profils exemples ? Les vrais prestataires ne sont pas touchés.')) return;
    const { error } = await supabase.from('prestataires').delete().eq('demo', true);
    if (error) { alert(error.message); return; }
    charger();
  }

  async function traiter(pl) {
    await supabase.from('plaintes').update({ traitee: true }).eq('id', pl.id);
    setPlaintes((ps) => ps.map((x) => (x.id === pl.id ? { ...x, traitee: true } : x)));
  }

  if (refus) {
    return (
      <div className="pile" style={{ gap: 14 }}>
        <span className="surtitre">Back-office Yawilink</span>
        <h1>Ce compte n'a pas accès au back-office</h1>
        <p className="sous">Vous êtes connecté avec <b>{refus.email}</b>. Pour lui donner l'accès, dans Supabase › SQL Editor :</p>
        <pre className="carte" style={{ whiteSpace: 'pre-wrap', fontSize: 13, margin: 0 }}>{`insert into public.admins (user_id)\nselect id from auth.users where email = '${refus.email}';`}</pre>
        <p className="petit">Puis rechargez cette page.</p>
        <button className="btn btn-blanc" onClick={async () => { await supabase.auth.signOut(); router.replace('/connexion'); }}>Se connecter avec un autre compte</button>
      </div>
    );
  }
  if (!ok) return <p className="vide">Chargement…</p>;
  const ouvertes = plaintes.filter((p) => !p.traitee).length;

  const aller = (r, filtre) => {
    if (r === 'prestataires') { setFiltrePresta(filtre || 'tous'); setPrestaOuvert(null); }
    setOnglet(r);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };
  const RUBRIQUES = [
    ['cockpit', 'Tableau de bord', <Gauge key="c" />],
    ['direct', `Missions en cours${aTraiter ? ` · ${aTraiter}` : ''}`, <Radio key="d" />, 'ACTIVITÉ'],
    ['requetes', `Demandes${nouvelles ? ` · ${nouvelles}` : ''}`, <Inbox key="r" />],
    ['plaintes', `Réclamations${ouvertes ? ` · ${ouvertes}` : ''}`, <ShieldAlert key="p" />],
    ['prestataires', `Prestataires${dossiers.length ? ` · ${dossiers.length} à vérifier` : ''}`, <HardHat key="h" />, 'MEMBRES'],
    ['clients', 'Clients', <Users key="u" />],
    ['visites', 'Visites du site', <BarChart3 key="v" />, 'AUTRES'],
    ['carte', 'Carte', <MapIco key="m" />],
    ['anciennes', 'Anciennes demandes', <Archive key="a" />],
  ];

  return (
    <div className="adm">
      <nav className="adm-menu" aria-label="Administration">
        {RUBRIQUES.map(([id, nom, ico, groupe]) => (
          <div key={id} className="adm-menu-el">
            {groupe && <small>{groupe}</small>}
            <button className={onglet === id ? 'on' : ''} onClick={() => aller(id)}>{ico}<span>{nom}</span></button>
          </div>
        ))}
        <div className="adm-menu-el adm-quitter">
          <button onClick={async () => { await supabase.auth.signOut(); router.replace('/'); }}><LogOut /><span>Se déconnecter</span></button>
        </div>
      </nav>
      <div className="adm-contenu">
      {onglet === 'cockpit' && <Cockpit aller={aller} ouvrirPresta={(id) => { setPrestaOuvert(id); setOnglet('prestataires'); }} />}
      {onglet === 'prestataires' && <Prestataires filtreInitial={filtrePresta} ouvrirId={prestaOuvert} />}
      {onglet === 'clients' && <Clients />}
      {onglet === 'visites' && <Visites />}

      {/* Toujours montés pour garder les compteurs, les bulles et l'écoute en temps réel */}
      <div style={{ display: onglet === 'direct' ? 'contents' : 'none' }}>
        <Direct onCompte={setATraiter} />
      </div>
      <div style={{ display: onglet === 'requetes' ? 'contents' : 'none' }}>
        <Requetes onCompte={setNouvelles} />
      </div>

      {onglet === 'anciennes' && (
        <>
          <h1 style={{ fontSize: 22 }}>Anciennes demandes</h1>
          <p className="petit">Les demandes envoyées directement aux prestataires avant la nouvelle version de l'application.</p>
          {demandes.length === 0 && <p className="vide">Aucune demande.</p>}
          {demandes.map((d) => (
            <div key={d.id} className="carte" style={{ gap: 8 }}>
              <div className="entete">
                <span className={`etat etat-${d.statut}`}>{LIBELLES[d.statut]}</span>
                <span className="petit" style={{ fontSize: 12 }}>{new Date(d.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
              <b style={{ fontSize: 14 }}>{d.prestataires?.nom} · {d.prestataires?.metiers?.nom}</b>
              <p style={{ fontSize: 14 }}>{d.besoin}</p>
            </div>
          ))}
        </>
      )}

      {onglet === 'carte' && (
        <>
          <h1 style={{ fontSize: 22 }}>Prestataires actifs · {actifs.length}</h1>
          <Carte hauteur={460} points={actifs.map((a) => ({ lat: a.latitude, lng: a.longitude, type: 'presta', titre: `${a.nom} · ${a.metiers?.nom || ''}${a.demo ? ' (exemple)' : ''}`, lien: `/p/${a.id}` }))} />
          <Legende elements={[['presta', 'Prestataire validé']]} />
          {actifs.some((a) => a.demo) && (
            <div className="alerte-demo" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {actifs.filter((a) => a.demo).length} profil(s) exemple(s) sont affichés aux clients. Supprimez-les quand vous aurez assez de vrais prestataires.
              <button className="btn btn-blanc btn-petit" onClick={supprimerExemples}>Supprimer les profils exemples</button>
            </div>
          )}
          {actifs.some((a) => a.latitude == null) && <p className="petit">{actifs.filter((a) => a.latitude == null).length} prestataire(s) sans position ne sont pas sur la carte.</p>}
        </>
      )}

      {onglet === 'plaintes' && (
        <>
          <h1 style={{ fontSize: 22 }}>Plaintes</h1>
          {plaintes.length === 0 && <p className="vide">Aucune plainte.</p>}
          {plaintes.map((pl) => (
            <div key={pl.id} className="carte" style={{ opacity: pl.traitee ? 0.6 : 1 }}>
              <div className="entete">
                <b style={{ fontSize: 15 }}>{pl.demandes?.prestataires?.nom}</b>
                <span className="petit" style={{ fontSize: 12 }}>{new Date(pl.created_at).toLocaleDateString('fr-FR')}</span>
              </div>
              <p style={{ fontSize: 14 }}>{pl.message}</p>
              <span className="petit">Demande : {pl.demandes?.besoin}</span>
              <a href={lienWhatsApp(pl.demandes?.client_telephone, 'Bonjour, ici l\'équipe Yawilink au sujet de votre signalement.')} target="_blank" rel="noreferrer">Contacter le client</a>
              {!pl.traitee && (
                <div className="grille2" style={{ gap: 8 }}>
                  {pl.demandes?.prestataires?.statut === 'valide'
                    ? <button className="btn btn-rouge btn-petit" onClick={() => suspendre(pl.demandes.prestataires.id)}>Suspendre</button>
                    : <span className="petit" style={{ alignSelf: 'center' }}>Prestataire {pl.demandes?.prestataires?.statut}</span>}
                  <button className="btn btn-blanc btn-petit" onClick={() => traiter(pl)}>Marquer traitée</button>
                </div>
              )}
            </div>
          ))}
        </>
      )}
      </div>
    </div>
  );
}
