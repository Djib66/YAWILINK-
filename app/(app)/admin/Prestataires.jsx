'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase, lienWhatsApp, initiales } from '@/lib/supabase';
import { presence } from '@/lib/marketplace';
import Carte from '@/components/Carte';
import { BadgeCertifie } from '@/components/Badges';
import { ArrowLeft, Award, Ban, Building2, CircleCheck, ExternalLink, IdCard, MessageCircle, RotateCcw, Search, ShieldCheck, Star, X } from 'lucide-react';

const STATUTS = { en_attente: ['À vérifier', 'jaune'], valide: ['Actif', 'vert'], refuse: ['Refusé', 'gris'], suspendu: ['Suspendu', 'rouge'] };
const FILTRES = [
  ['tous', 'Tous'], ['en_ligne', 'En ligne'], ['en_attente', 'À vérifier'], ['valide', 'Actifs'], ['suspendu', 'Suspendus'], ['refuse', 'Refusés'],
];
const CHAMPS_BASE = 'id, nom, whatsapp, photo_url, piece_identite_path, statut, motif_refus, created_at, valide_le, note_moyenne, nb_avis, nb_terminees, demo, derniere_activite, disponible, type_compte, entreprise_nom, rccm, nif, verif_identite, verif_entreprise, verif_competences, latitude, longitude, adresse, metiers(nom), prestataire_communes(communes(nom)), photos_travaux(id, url)';
const CHAMPS = `${CHAMPS_BASE}, certifie`;
const jour = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');

// Membres prestataires : liste, filtres, et fiche complète avec les actions de l'équipe
export default function Prestataires({ filtreInitial = 'tous', ouvrirId = null }) {
  const [liste, setListe] = useState(null);
  const [filtre, setFiltre] = useState(filtreInitial);
  const [q, setQ] = useState('');
  const [fiche, setFiche] = useState(ouvrirId);
  const [msg, setMsg] = useState('');

  async function charger() {
    let r = await supabase.from('prestataires').select(CHAMPS).order('created_at', { ascending: false });
    if (r.error) r = await supabase.from('prestataires').select(CHAMPS_BASE).order('created_at', { ascending: false }); // avant la mise à jour 0010
    const { data, error } = r;
    if (error) setMsg(error.message);
    setListe(data || []);
  }
  useEffect(() => { charger(); }, []);
  useEffect(() => { setFiltre(filtreInitial); }, [filtreInitial]);
  useEffect(() => { if (ouvrirId) setFiche(ouvrirId); }, [ouvrirId]);

  const vus = useMemo(() => {
    if (!liste) return [];
    const m = q.trim().toLowerCase();
    return liste.filter((p) => {
      if (filtre === 'en_ligne' && !(p.statut === 'valide' && p.disponible !== false && presence(p.derniere_activite).enLigne)) return false;
      if (!['tous', 'en_ligne'].includes(filtre) && p.statut !== filtre) return false;
      return !m || p.nom.toLowerCase().includes(m) || String(p.whatsapp).includes(m) || (p.metiers?.nom || '').toLowerCase().includes(m);
    });
  }, [liste, filtre, q]);

  const nombre = (f) => (liste || []).filter((p) => (f === 'tous' ? true : f === 'en_ligne' ? p.statut === 'valide' && p.disponible !== false && presence(p.derniere_activite).enLigne : p.statut === f)).length;
  const p = fiche && liste?.find((x) => x.id === fiche);

  if (p) return <Fiche p={p} retour={() => setFiche(null)} maj={(np) => setListe((l) => l.map((x) => (x.id === np.id ? { ...x, ...np } : x)))} />;

  return (
    <div className="pile" style={{ gap: 14 }}>
      <h1 style={{ fontSize: 24 }}>Prestataires</h1>
      <label className="ck-recherche">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, numéro ou métier" aria-label="Chercher un prestataire" />
        {q && <button onClick={() => setQ('')} aria-label="Effacer"><X size={16} /></button>}
      </label>
      <div className="ck-chips">
        {FILTRES.map(([id, nom]) => (
          <button key={id} className={filtre === id ? 'on' : ''} onClick={() => setFiltre(id)}>{nom} · {nombre(id)}</button>
        ))}
      </div>
      {msg && <p className="erreur">{msg}</p>}
      {!liste ? <p className="vide">Chargement…</p> : vus.length === 0 ? <p className="vide">Aucun prestataire dans cette liste.</p> : (
        <div className="ck-liste">
          {vus.map((x) => {
            const pr = presence(x.derniere_activite);
            const [lib, ton] = STATUTS[x.statut] || [x.statut, 'gris'];
            return (
              <button key={x.id} className="ck-membre" onClick={() => setFiche(x.id)}>
                {x.photo_url ? <img src={x.photo_url} alt="" className="avatar" /> : <span className="avatar">{initiales(x.nom)}</span>}
                <span className="ck-membre-txt">
                  <b>{x.nom}{x.certifie && <BadgeCertifie taille={15} />}{x.demo ? ' (exemple)' : ''}</b>
                  <small>{x.whatsapp} · {x.metiers?.nom} · {x.prestataire_communes.map((z) => z.communes?.nom).join(', ') || 'zone non indiquée'}</small>
                  <small>{x.statut === 'valide' ? (x.disponible === false ? 'Indisponible' : pr.texte) : `Inscrit le ${jour(x.created_at)}`}</small>
                </span>
                <span className={`ck-statut ${ton}`}>{lib}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Fiche({ p, retour, maj }) {
  const [identite, setIdentite] = useState('');
  const [motif, setMotif] = useState(null); // null = fermé ; texte = en cours de saisie
  const [occupe, setOccupe] = useState(false);
  const [msg, setMsg] = useState('');
  const pr = presence(p.derniere_activite);
  const [lib, ton] = STATUTS[p.statut] || [p.statut, 'gris'];

  async function changer(champs, texte) {
    setOccupe(true); setMsg('');
    const { error } = await supabase.from('prestataires').update(champs).eq('id', p.id);
    setOccupe(false);
    if (error) { setMsg(error.message); return; }
    maj({ id: p.id, ...champs });
    setMsg(texte);
  }

  async function voirIdentite() {
    const { data } = await supabase.storage.from('identites').createSignedUrl(p.piece_identite_path, 600);
    if (data?.signedUrl) { setIdentite(data.signedUrl); window.open(data.signedUrl, '_blank', 'noopener'); } else setMsg('Pièce d\'identité introuvable.');
  }

  const Verif = ({ champ, icone, nom }) => (
    <label className="ck-verif interrupteur">
      <span>{icone}{nom}</span>
      <input type="checkbox" checked={!!p[champ]} disabled={occupe} onChange={(e) => changer({ [champ]: e.target.checked }, e.target.checked ? `${nom} : badge ajouté.` : `${nom} : badge retiré.`)} />
    </label>
  );

  return (
    <div className="pile" style={{ gap: 14 }}>
      <button className="btn btn-blanc btn-petit ck-retour" onClick={retour}><ArrowLeft size={18} /> Prestataires</button>
      <div className="carte ck-fiche-tete">
        {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" style={{ width: 64, height: 64 }} /> : <span className="avatar" style={{ width: 64, height: 64, fontSize: 20 }}>{initiales(p.nom)}</span>}
        <div className="pile" style={{ gap: 4 }}>
          <h1 style={{ fontSize: 22 }}>{p.nom}{p.certifie && <BadgeCertifie taille={20} />}{p.demo ? ' (exemple)' : ''}</h1>
          <span className="petit">{p.metiers?.nom} · {p.type_compte === 'entreprise' ? `Entreprise${p.entreprise_nom ? ` ${p.entreprise_nom}` : ''}` : 'Artisan indépendant'}</span>
          <span className="ligne" style={{ gap: 8, flexWrap: 'wrap' }}>
            <span className={`ck-statut ${ton}`}>{lib}</span>
            {p.statut === 'valide' && <span className={`presence ${pr.enLigne && p.disponible !== false ? 'on' : ''}`}><i /> {p.disponible === false ? 'Indisponible' : pr.texte}</span>}
          </span>
        </div>
      </div>

      <div className="carte ck-infos">
        <div><span>Téléphone</span><b><a href={`tel:${String(p.whatsapp).replace(/\s/g, '')}`}>{p.whatsapp}</a></b></div>
        <div><span>Zones</span><b>{p.prestataire_communes.map((z) => z.communes?.nom).join(', ') || '–'}</b></div>
        <div><span>Inscrit le</span><b>{jour(p.created_at)}</b></div>
        <div><span>Validé le</span><b>{jour(p.valide_le)}</b></div>
        <div><span>Missions terminées</span><b>{p.nb_terminees ?? 0}</b></div>
        <div><span>Note</span><b>{p.note_moyenne ? <><Star size={14} /> {String(p.note_moyenne).replace('.', ',')} ({p.nb_avis} avis)</> : 'Pas encore noté'}</b></div>
        {p.type_compte === 'entreprise' && <div><span>RCCM / NIF</span><b>{p.rccm || '–'} / {p.nif || '–'}</b></div>}
        {p.motif_refus && <div><span>Motif du refus</span><b>{p.motif_refus}</b></div>}
      </div>

      <div className="ck-deux">
        <section className="carte">
          <h2 className="ck-h2">Vérifications (badges visibles par les clients)</h2>
          {p.piece_identite_path
            ? <button className="btn btn-blanc btn-petit" onClick={voirIdentite}><IdCard size={16} /> Ouvrir la pièce d'identité</button>
            : <span className="petit">Pas de pièce d'identité envoyée.</span>}
          {identite && <span className="petit">Lien ouvert dans un nouvel onglet (valable 10 min).</span>}
          {'certifie' in p && <Verif champ="certifie" icone={<BadgeCertifie taille={16} />} nom="Certifié (badge bleu)" />}
          <Verif champ="verif_identite" icone={<ShieldCheck size={16} />} nom="Identité vérifiée" />
          {p.type_compte === 'entreprise' && <Verif champ="verif_entreprise" icone={<Building2 size={16} />} nom="Entreprise vérifiée" />}
          <Verif champ="verif_competences" icone={<Award size={16} />} nom="Compétences vérifiées" />
        </section>
        <section className="carte">
          <h2 className="ck-h2">Actions</h2>
          <div className="grille2" style={{ gap: 8 }}>
            {p.statut !== 'valide' && <button className="btn btn-vert btn-petit" disabled={occupe} onClick={() => changer({ statut: 'valide', valide_le: p.valide_le || new Date().toISOString(), motif_refus: null }, p.statut === 'suspendu' ? 'Prestataire réactivé : il est de nouveau visible.' : 'Prestataire validé : il est visible par les clients.')}><CircleCheck size={16} /> {p.statut === 'suspendu' ? 'Réactiver' : 'Valider'}</button>}
            {p.statut === 'valide' && <button className="btn btn-rouge btn-petit" disabled={occupe} onClick={() => changer({ statut: 'suspendu' }, 'Prestataire suspendu : il n\'est plus visible.')}><Ban size={16} /> Suspendre</button>}
            {p.statut === 'en_attente' && <button className="btn btn-blanc btn-petit" disabled={occupe} onClick={() => setMotif('')}><X size={16} /> Refuser</button>}
            {p.statut === 'refuse' && <button className="btn btn-blanc btn-petit" disabled={occupe} onClick={() => changer({ statut: 'en_attente', motif_refus: null }, 'Dossier remis « à vérifier ».')}><RotateCcw size={16} /> Revoir le dossier</button>}
            <a className="btn btn-blanc btn-petit" href={lienWhatsApp(p.whatsapp, 'Bonjour, ici l\'équipe Yawilink.')} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
            {p.statut === 'valide' && <Link className="btn btn-blanc btn-petit" href={`/p/${p.id}`}><ExternalLink size={16} /> Profil public</Link>}
          </div>
          {motif !== null && (
            <div className="pile" style={{ gap: 8 }}>
              <textarea value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Motif du refus (le prestataire le verra dans son espace)" rows={3} />
              <div className="grille2" style={{ gap: 8 }}>
                <button className="btn btn-blanc btn-petit" onClick={() => setMotif(null)}>Annuler</button>
                <button className="btn btn-rouge btn-petit" disabled={!motif.trim() || occupe} onClick={async () => { await changer({ statut: 'refuse', motif_refus: motif.trim() }, 'Dossier refusé.'); setMotif(null); }}>Confirmer le refus</button>
              </div>
            </div>
          )}
          {msg && <p className="petit" role="status" style={{ color: 'var(--vert-texte)', fontWeight: 600 }}>{msg}</p>}
        </section>
      </div>

      {p.photos_travaux.length > 0 && (
        <section className="carte">
          <h2 className="ck-h2">Photos de travaux · {p.photos_travaux.length}</h2>
          <div className="grille3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))' }}>{p.photos_travaux.map((ph) => <a key={ph.id} href={ph.url} target="_blank" rel="noreferrer"><img src={ph.url} alt="Travail" className="photo" /></a>)}</div>
        </section>
      )}
      {p.latitude != null && (
        <section className="carte">
          <h2 className="ck-h2">Atelier</h2>
          <Carte hauteur={220} points={[{ lat: p.latitude, lng: p.longitude, type: 'presta', titre: p.nom }]} />
          {p.adresse && <span className="petit">{p.adresse}</span>}
        </section>
      )}
    </div>
  );
}
