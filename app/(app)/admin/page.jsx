'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, lienWhatsApp, initiales } from '@/lib/supabase';
import Requetes from './Requetes';
import Direct from './Direct';
import Carte, { Legende } from '@/components/Carte';

const LIBELLES = { nouvelle: 'Nouvelle', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };

export default function Admin() {
  const router = useRouter();
  const [ok, setOk] = useState(false);
  const [refus, setRefus] = useState(null); // compte connecté sans droits back-office
  const [onglet, setOnglet] = useState('direct');
  const [aTraiter, setATraiter] = useState(0);
  const [nouvelles, setNouvelles] = useState(0);
  const [dossiers, setDossiers] = useState([]);
  const [demandes, setDemandes] = useState([]);
  const [plaintes, setPlaintes] = useState([]);
  const [actifs, setActifs] = useState([]);
  const [ouvert, setOuvert] = useState(null); // dossier affiché en détail
  const [identiteUrl, setIdentiteUrl] = useState('');

  async function charger() {
    const [d, dem, pl, act] = await Promise.all([
      supabase.from('prestataires')
        .select('id, nom, whatsapp, photo_url, piece_identite_path, created_at, latitude, longitude, adresse, metiers(nom), prestataire_communes(communes(nom)), photos_travaux(id, url)')
        .eq('statut', 'en_attente').order('created_at'),
      supabase.from('demandes')
        .select('id, besoin, statut, created_at, prestataires(nom, metiers(nom))')
        .order('created_at', { ascending: false }).limit(100),
      supabase.from('plaintes')
        .select('id, message, traitee, created_at, demandes(besoin, client_telephone, prestataires(id, nom, statut))')
        .order('created_at', { ascending: false }),
      supabase.from('prestataires').select('id, nom, latitude, longitude, demo, metiers(nom)').eq('statut', 'valide'),
    ]);
    setDossiers(d.data || []);
    setDemandes(dem.data || []);
    setPlaintes(pl.data || []);
    setActifs(act.data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      // Pas connecté (ou simple client) : page de connexion de l'équipe
      if (!u || u.is_anonymous) { router.replace('/admin/connexion'); return; }
      const { data: a } = await supabase.from('admins').select('user_id').eq('user_id', u.id).maybeSingle();
      if (!a) { setRefus(u); return; }
      setOk(true);
      charger();
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function voir(d) {
    setOuvert(d.id === ouvert ? null : d.id);
    setIdentiteUrl('');
    if (d.id !== ouvert && d.piece_identite_path) {
      const { data } = await supabase.storage.from('identites').createSignedUrl(d.piece_identite_path, 600);
      setIdentiteUrl(data?.signedUrl || '');
    }
  }

  async function valider(d) {
    const { error } = await supabase.from('prestataires').update({ statut: 'valide', valide_le: new Date().toISOString(), motif_refus: null }).eq('id', d.id);
    if (error) { alert(error.message); return; }
    setDossiers((ds) => ds.filter((x) => x.id !== d.id));
  }

  async function refuser(d) {
    const motif = prompt('Motif du refus (affiché dans l\'espace pro du prestataire) :');
    if (motif === null) return;
    const { error } = await supabase.from('prestataires').update({ statut: 'refuse', motif_refus: motif }).eq('id', d.id);
    if (error) { alert(error.message); return; }
    setDossiers((ds) => ds.filter((x) => x.id !== d.id));
  }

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
        <button className="btn btn-blanc" onClick={async () => { await supabase.auth.signOut(); router.replace('/admin/connexion'); }}>Se connecter avec un autre compte</button>
      </div>
    );
  }
  if (!ok) return <p className="vide">Chargement…</p>;
  const ouvertes = plaintes.filter((p) => !p.traitee).length;

  return (
    <>
      <div className="entete">
        <span className="surtitre">Back-office Yawilink</span>
        <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={async () => { await supabase.auth.signOut(); router.replace('/'); }}>Quitter</button>
      </div>
      <div className="onglets">
        <button className={`onglet ${onglet === 'direct' ? 'on' : ''}`} onClick={() => setOnglet('direct')}>En direct{aTraiter ? ` · ${aTraiter}` : ''}</button>
        <button className={`onglet ${onglet === 'requetes' ? 'on' : ''}`} onClick={() => setOnglet('requetes')}>Clients{nouvelles ? ` · ${nouvelles}` : ''}</button>
        <button className={`onglet ${onglet === 'valider' ? 'on' : ''}`} onClick={() => setOnglet('valider')}>À valider · {dossiers.length}</button>
        <button className={`onglet ${onglet === 'demandes' ? 'on' : ''}`} onClick={() => setOnglet('demandes')}>Anciennes</button>
        <button className={`onglet ${onglet === 'plaintes' ? 'on' : ''}`} onClick={() => setOnglet('plaintes')}>Plaintes{ouvertes ? ` · ${ouvertes}` : ''}</button>
        <button className={`onglet ${onglet === 'carte' ? 'on' : ''}`} onClick={() => setOnglet('carte')}>Carte</button>
      </div>

      {/* Toujours montés pour garder les compteurs, les bulles et l'écoute en temps réel */}
      <div style={{ display: onglet === 'direct' ? 'contents' : 'none' }}>
        <Direct onCompte={setATraiter} />
      </div>
      <div style={{ display: onglet === 'requetes' ? 'contents' : 'none' }}>
        <Requetes onCompte={setNouvelles} />
      </div>

      {onglet === 'valider' && (
        <>
          <h1 style={{ fontSize: 22 }}>Dossiers à valider</h1>
          {dossiers.length === 0 && <p className="vide">Aucun dossier en attente.</p>}
          {dossiers.map((d) => (
            <div key={d.id} className="carte">
              <div className="ligne">
                {d.photo_url ? <img src={d.photo_url} alt="" className="avatar" style={{ width: 52, height: 52 }} /> : <div className="avatar" style={{ width: 52, height: 52, fontSize: 16 }}>{initiales(d.nom)}</div>}
                <div className="pile" style={{ gap: 3 }}>
                  <b style={{ fontSize: 16 }}>{d.nom}</b>
                  <span className="petit">{d.metiers?.nom} · {d.prestataire_communes.map((z) => z.communes?.nom).join(', ')}</span>
                  <span className="petit">{d.whatsapp}</span>
                </div>
              </div>
              <button className="btn btn-blanc btn-petit" onClick={() => voir(d)}>{ouvert === d.id ? 'Masquer le dossier' : `Voir le dossier (${d.photos_travaux.length} photos)`}</button>
              {ouvert === d.id && (
                <div className="pile">
                  <div className="grille3">{d.photos_travaux.map((ph) => <a key={ph.id} href={ph.url} target="_blank" rel="noreferrer"><img src={ph.url} alt="Travail" className="photo" /></a>)}</div>
                  {d.latitude != null
                    ? <><Carte hauteur={200} points={[{ lat: d.latitude, lng: d.longitude, type: 'presta', titre: d.nom }]} />{d.adresse && <span className="petit">{d.adresse}</span>}</>
                    : <span className="petit">Position de l'atelier non indiquée</span>}
                  {identiteUrl ? <a href={identiteUrl} target="_blank" rel="noreferrer">Ouvrir la pièce d'identité</a> : <span className="petit">Pièce d'identité indisponible</span>}
                </div>
              )}
              <div className="grille2" style={{ gap: 8 }}>
                <button className="btn btn-rouge btn-petit" onClick={() => refuser(d)}>Refuser</button>
                <button className="btn btn-vert btn-petit" onClick={() => valider(d)}>Valider</button>
              </div>
            </div>
          ))}
          <p className="petit">Un prestataire validé apparaît aussitôt dans la liste client. Il est prévenu par une notification dans son espace pro.</p>
        </>
      )}

      {onglet === 'demandes' && (
        <>
          <h1 style={{ fontSize: 22 }}>Toutes les demandes</h1>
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
    </>
  );
}
