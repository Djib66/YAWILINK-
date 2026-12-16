'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { demanderPosition } from '@/lib/position';
import Carte from '@/components/Carte';
import Retour from '@/components/Retour';

async function envoyerFichier(bucket, uid, fichier) {
  const ext = (fichier.name.split('.').pop() || 'jpg').toLowerCase();
  const chemin = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(chemin, fichier);
  if (error) throw error;
  return chemin;
}

export default function Inscription() {
  const router = useRouter();
  const [uid, setUid] = useState(null);
  const [metiers, setMetiers] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [nom, setNom] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [metier, setMetier] = useState('');
  const [zones, setZones] = useState([]);
  const [travaux, setTravaux] = useState([]);
  const [identite, setIdentite] = useState(null);
  const [profil, setProfil] = useState(null);
  const [lieu, setLieu] = useState(null);
  const [adresse, setAdresse] = useState('');
  const [localisation, setLocalisation] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u) { router.replace('/connexion'); return; }
      const { data: p } = await supabase.from('prestataires').select('id').eq('user_id', u.id).maybeSingle();
      if (p) { router.replace('/pro'); return; }
      setUid(u.id);
      // Reprendre le nom et le numéro donnés à la création du compte
      const { data: pr } = await supabase.from('profils').select('nom, telephone').eq('user_id', u.id).maybeSingle();
      if (pr?.nom) setNom((v) => v || pr.nom);
      if (pr?.telephone) setWhatsapp((v) => v || pr.telephone);
    });
    supabase.from('metiers').select('id, nom').eq('actif', true).order('id').then(({ data }) => setMetiers(data || []));
    supabase.from('communes').select('id, nom').order('nom').then(({ data }) => setCommunes(data || []));
  }, [router]);

  async function localiser() {
    setLocalisation('attente');
    try { setLieu(await demanderPosition()); setLocalisation(''); }
    catch (e) { setLocalisation(e.message); }
  }

  const basculer = (id) => setZones((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]));

  async function envoyer() {
    setErreur('');
    if (!nom.trim() || !whatsapp.trim() || !metier || zones.length === 0) { setErreur('Remplissez votre nom, téléphone, métier et au moins une commune.'); return; }
    if (!lieu) { setErreur('Indiquez où se trouve votre atelier sur la carte.'); return; }
    if (travaux.length < 3) { setErreur('Ajoutez au moins 3 photos de vos travaux.'); return; }
    if (!identite) { setErreur('Ajoutez votre pièce d\'identité.'); return; }
    setEnvoi(true);
    try {
      const pubUrl = (chemin) => supabase.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
      const cheminId = await envoyerFichier('identites', uid, identite);
      const photoUrl = profil ? pubUrl(await envoyerFichier('photos', uid, profil)) : null;

      const { data: p, error } = await supabase.from('prestataires')
        .insert({ user_id: uid, nom: nom.trim(), whatsapp: whatsapp.trim(), metier_id: Number(metier), photo_url: photoUrl, piece_identite_path: cheminId, latitude: lieu.lat, longitude: lieu.lng, adresse: adresse.trim() || null })
        .select('id').single();
      if (error) throw error;

      const { error: e1 } = await supabase.from('prestataire_communes').insert(zones.map((c) => ({ prestataire_id: p.id, commune_id: c })));
      if (e1) throw e1;
      for (const f of travaux) {
        const url = pubUrl(await envoyerFichier('photos', uid, f));
        const { error: e2 } = await supabase.from('photos_travaux').insert({ prestataire_id: p.id, url });
        if (e2) throw e2;
      }
      router.replace('/pro');
    } catch (e) {
      setErreur(e.message || 'Erreur lors de l\'envoi.');
      setEnvoi(false);
    }
  }

  if (!uid) return <p className="vide">Chargement…</p>;

  return (
    <>
      <Retour href="/connexion" />
      <span className="surtitre">Espace pro · Inscription</span>
      <div className="pile" style={{ gap: 8 }}>
        <h1>Votre dossier</h1>
        <p className="sous">Votre profil sera visible dès que notre équipe l'aura validé.</p>
      </div>
      <div className="carte" style={{ gap: 16, padding: 18 }}>
        <div className="champ">
          <label htmlFor="nom">Nom ou nom de l'atelier</label>
          <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="wa">Numéro de téléphone</label>
          <input id="wa" type="tel" inputMode="tel" placeholder="+224" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="metier">Votre métier</label>
          <select id="metier" value={metier} onChange={(e) => setMetier(e.target.value)}>
            <option value="">Choisir</option>
            {metiers.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
          </select>
        </div>
        <div className="pile" style={{ gap: 8 }}>
          <label>Communes où vous intervenez</label>
          <div className="puces">
            {communes.map((c) => (
              <button key={c.id} type="button" className={`puce ${zones.includes(c.id) ? 'on' : ''}`} onClick={() => basculer(c.id)}>{c.nom}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="carte" style={{ gap: 14, padding: 18 }}>
        <h2>Où se trouve votre atelier ?</h2>
        <p className="petit">Les clients verront à quelle distance vous êtes. Si vous vous déplacez chez les clients, indiquez votre point de départ habituel.</p>
        <button type="button" className="btn btn-blanc" disabled={localisation === 'attente'} onClick={localiser}>
          {localisation === 'attente' ? 'Recherche…' : 'Je suis à mon atelier : utiliser ma position'}
        </button>
        {localisation && localisation !== 'attente' && <div className="erreur">{localisation}</div>}
        <Carte hauteur={240} points={lieu ? [{ ...lieu, type: 'presta', titre: 'Mon atelier' }] : []} onClic={(lat, lng) => setLieu({ lat, lng })} ajuster={false} />
        <p className="petit">{lieu ? 'Point placé. Touchez la carte pour le déplacer si besoin.' : 'Ou touchez la carte à l\'endroit de votre atelier.'}</p>
        <div className="champ">
          <label htmlFor="adresse">Repère (facultatif)</label>
          <input id="adresse" placeholder="Ex. : à côté de la station, en face de l'école" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
        </div>
      </div>
      <div className="carte" style={{ gap: 14, padding: 18 }}>
        <h2>Vos documents</h2>
        <label className="fichier">
          <input type="file" accept="image/*" multiple onChange={(e) => setTravaux(Array.from(e.target.files || []).slice(0, 10))} />
          <span className="pile" style={{ gap: 2 }}><b style={{ fontSize: 15 }}>Photos de vos travaux</b><span className="petit">{travaux.length ? `${travaux.length} photo(s) choisie(s)` : '3 photos minimum'}</span></span>
        </label>
        <label className="fichier">
          <input type="file" accept="image/*,application/pdf" onChange={(e) => setIdentite(e.target.files?.[0] || null)} />
          <span className="pile" style={{ gap: 2 }}><b style={{ fontSize: 15 }}>Pièce d'identité</b><span className="petit">{identite ? identite.name : 'Visible uniquement par notre équipe'}</span></span>
        </label>
        <label className="fichier">
          <input type="file" accept="image/*" onChange={(e) => setProfil(e.target.files?.[0] || null)} />
          <span className="pile" style={{ gap: 2 }}><b style={{ fontSize: 15 }}>Photo de profil</b><span className="petit">{profil ? profil.name : 'Vous ou votre atelier (facultatif)'}</span></span>
        </label>
      </div>
      {erreur && <div className="erreur">{erreur}</div>}
      <button className="btn btn-vert" disabled={envoi} onClick={envoyer}>{envoi ? 'Envoi en cours…' : 'Envoyer mon dossier'}</button>
      <p className="petit" style={{ textAlign: 'center' }}>Vous recevrez la réponse par notification dans votre espace pro.</p>
    </>
  );
}
