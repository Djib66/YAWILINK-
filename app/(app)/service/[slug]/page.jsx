'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { compresserImage } from '@/lib/images';
import { garderPosition } from '@/lib/position';

const MAX_PHOTOS = 3;

export default function Service() {
  const { slug } = useParams();
  const metier = trouverMetier(slug);
  const [mode, setMode] = useState('choix'); // choix | ecrire | envoye

  if (!metier) {
    return (
      <>
        <Link href="/" className="retour" aria-label="Retour">←</Link>
        <p className="vide">Ce métier n'existe pas. <Link href="/">Voir tous les métiers</Link></p>
      </>
    );
  }

  return (
    <>
      <div className="ligne">
        {mode === 'ecrire'
          ? <button className="retour" onClick={() => setMode('choix')} aria-label="Retour">←</button>
          : <Link href="/" className="retour" aria-label="Retour">←</Link>}
        <div className="ligne" style={{ gap: 10 }}>
          <span className="icone-titre" aria-hidden>{metier.icone}</span>
          <h1 style={{ fontSize: 22 }}>{metier.nom}</h1>
        </div>
      </div>

      {mode === 'choix' && <Choix metier={metier} onEcrire={() => setMode('ecrire')} />}
      {mode === 'ecrire' && <Formulaire metier={metier} onEnvoye={() => setMode('envoye')} />}
      {mode === 'envoye' && <Envoye metier={metier} />}
    </>
  );
}

function Choix({ metier, onEcrire }) {
  return (
    <>
      <p className="sous">Comment voulez-vous nous expliquer votre besoin ?</p>

      {/* Option 1 : appel direct (recommandée) */}
      <a href={lienAppel()} className="option option-appel">
        <span className="option-badge">Recommandé · le plus rapide</span>
        <span className="option-icone" aria-hidden>📞</span>
        <span className="option-titre">Appeler maintenant</span>
        <span className="option-texte">Un conseiller Yawilink vous répond 24h/24 et vous envoie le {metier.nom.toLowerCase()} le plus proche.</span>
        <span className="option-numero">{TELEPHONE_YAWILINK}</span>
      </a>

      {/* Option 2 : message + photo */}
      <button className="option option-ecrire" onClick={onEcrire}>
        <span className="option-icone" aria-hidden>📸</span>
        <span className="option-titre">Écrire et envoyer une photo</span>
        <span className="option-texte">Décrivez le problème, ajoutez une photo. On vous rappelle tout de suite.</span>
      </button>

      <div className="info">✓ Professionnels vérifiés (identité et travaux) &nbsp;·&nbsp; ✓ Sans créer de compte</div>
    </>
  );
}

function Formulaire({ metier, onEnvoye }) {
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]); // { fichier, apercu }
  const [telephone, setTelephone] = useState('');
  const [nom, setNom] = useState('');
  const [repere, setRepere] = useState('');
  const [position, setPosition] = useState({ etat: 'attente' }); // attente | ok | refuse | indispo
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const champPhoto = useRef(null);

  function localiser() {
    if (!('geolocation' in navigator)) { setPosition({ etat: 'indispo' }); return; }
    setPosition({ etat: 'attente' });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
        garderPosition(pos); // partagée avec le reste du site (liste, suivi)
        setPosition({ etat: 'ok', ...pos, precision: Math.round(p.coords.accuracy) });
      },
      (e) => setPosition({ etat: e.code === 1 ? 'refuse' : 'indispo' }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }

  // La position est demandée dès l'ouverture du formulaire
  useEffect(localiser, []);

  // Libère les aperçus des photos quand on quitte la page
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.apercu)), []); // eslint-disable-line react-hooks/exhaustive-deps

  function ajouterPhotos(e) {
    const nouvelles = Array.from(e.target.files || [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, MAX_PHOTOS - photos.length)
      .map((f) => ({ fichier: f, apercu: URL.createObjectURL(f) }));
    setPhotos((ps) => [...ps, ...nouvelles]);
    e.target.value = '';
  }

  function retirerPhoto(i) {
    setPhotos((ps) => {
      URL.revokeObjectURL(ps[i].apercu);
      return ps.filter((_, j) => j !== i);
    });
  }

  function ajouterExemple(ex) {
    setDescription((d) => (d.trim() ? `${d.trim()}. ${ex}` : ex));
  }

  async function envoyer(e) {
    e.preventDefault();
    setErreur('');
    const tel = telephone.replace(/[^\d+]/g, '');
    if (description.trim().length < 3 && photos.length === 0) { setErreur('Décrivez votre problème ou ajoutez une photo.'); return; }
    if (tel.replace('+', '').length < 8) { setErreur('Entrez un numéro de téléphone valide pour qu\'on puisse vous rappeler.'); return; }
    if (position.etat !== 'ok' && repere.trim().length < 3) { setErreur('Indiquez votre quartier ou un repère pour qu\'on vous trouve.'); return; }

    setEnvoi(true);
    try {
      // 1. Envoi des photos (dossier unique pour cette demande)
      const dossier = crypto.randomUUID();
      const chemins = [];
      for (let i = 0; i < photos.length; i++) {
        const blob = await compresserImage(photos[i].fichier);
        const chemin = `${dossier}/${i + 1}.jpg`;
        const { error } = await supabase.storage.from('requetes').upload(chemin, blob, { contentType: 'image/jpeg' });
        if (error) throw new Error('Envoi de la photo impossible. Vérifiez votre connexion.');
        chemins.push(chemin);
      }

      // 2. Enregistrement de la demande
      const { error } = await supabase.rpc('creer_requete', {
        p_metier: metier.slug,
        p_description: description.trim() || '(photo uniquement)',
        p_telephone: tel,
        p_nom: nom.trim() || null,
        p_latitude: position.etat === 'ok' ? position.lat : null,
        p_longitude: position.etat === 'ok' ? position.lng : null,
        p_precision: position.etat === 'ok' ? position.precision : null,
        p_repere: repere.trim() || null,
        p_photos: chemins,
      });
      if (error) throw new Error(error.message);
      onEnvoye();
    } catch (err) {
      setErreur(err.message || 'Une erreur est survenue. Réessayez ou appelez-nous.');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form className="pile" style={{ gap: 18 }} onSubmit={envoyer}>
      {/* 1. Description */}
      <div className="champ">
        <label htmlFor="description">1. Quel est le problème ?</label>
        <textarea id="description" rows={4} maxLength={2000} placeholder="Ex. : le moteur chauffe et de la fumée sort du capot" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="puces">
          {metier.exemples.map((ex) => (
            <button type="button" key={ex} className="puce" onClick={() => ajouterExemple(ex)}>+ {ex}</button>
          ))}
        </div>
      </div>

      {/* 2. Photos */}
      <div className="champ">
        <label>2. Photo du problème <span className="petit" style={{ fontWeight: 400 }}>(facultatif, {MAX_PHOTOS} max)</span></label>
        <div className="grille3">
          {photos.map((p, i) => (
            <div key={p.apercu} className="vignette">
              <img src={p.apercu} alt={`Photo ${i + 1}`} className="photo" />
              <button type="button" className="vignette-retirer" onClick={() => retirerPhoto(i)} aria-label="Retirer la photo">×</button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button type="button" className="ajout-photo" onClick={() => champPhoto.current?.click()}>
              <span style={{ fontSize: 26 }}>📷</span>
              <span>Prendre une photo</span>
            </button>
          )}
        </div>
        {/* capture="environment" ouvre directement l'appareil photo sur téléphone */}
        <input ref={champPhoto} type="file" accept="image/*" capture="environment" multiple hidden onChange={ajouterPhotos} />
      </div>

      {/* 3. Position */}
      <div className="champ">
        <label>3. Où êtes-vous ?</label>
        <div className={`position position-${position.etat}`}>
          {position.etat === 'attente' && <span>📍 Recherche de votre position…</span>}
          {position.etat === 'ok' && (
            <span>📍 Position trouvée <span className="petit">(à ~{position.precision} m près)</span></span>
          )}
          {position.etat === 'refuse' && (
            <span>📍 Position non autorisée. Autorisez la localisation dans votre navigateur, ou écrivez votre repère ci-dessous.</span>
          )}
          {position.etat === 'indispo' && <span>📍 Position introuvable. Écrivez votre quartier ou un repère ci-dessous.</span>}
          {position.etat !== 'ok' && position.etat !== 'attente' && (
            <button type="button" className="btn btn-blanc btn-petit" onClick={localiser}>Réessayer</button>
          )}
        </div>
        <input type="text" maxLength={300} placeholder="Quartier, repère : ex. Bambeto, près de la station Total" value={repere} onChange={(e) => setRepere(e.target.value)} />
      </div>

      {/* 4. Contact */}
      <div className="champ">
        <label htmlFor="telephone">4. Votre numéro (on vous rappelle)</label>
        <input id="telephone" type="tel" inputMode="tel" autoComplete="tel" placeholder="6XX XX XX XX" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
        <input type="text" autoComplete="name" placeholder="Votre prénom (facultatif)" value={nom} onChange={(e) => setNom(e.target.value)} />
      </div>

      {erreur && <div className="erreur">{erreur}</div>}

      <button type="submit" className="btn btn-vert" disabled={envoi}>
        {envoi ? 'Envoi en cours…' : 'Envoyer ma demande'}
      </button>
      <a href={lienAppel()} className="petit" style={{ textAlign: 'center' }}>Pressé ? Appelez-nous : {TELEPHONE_YAWILINK}</a>
    </form>
  );
}

function Envoye({ metier }) {
  return (
    <div className="pile" style={{ gap: 18, textAlign: 'center', alignItems: 'center', paddingTop: 24 }}>
      <div className="succes-rond" aria-hidden>✓</div>
      <h1 style={{ fontSize: 24 }}>Demande reçue !</h1>
      <p className="sous">L'équipe Yawilink cherche le {metier.nom.toLowerCase()} le plus proche de vous. <b>On vous appelle dans quelques minutes.</b></p>
      <a href={lienAppel()} className="btn btn-blanc">📞 Appeler Yawilink</a>
      <Link href="/" className="petit">Retour à l'accueil</Link>
    </div>
  );
}
