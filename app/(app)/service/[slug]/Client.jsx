'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { compresserImage } from '@/lib/images';
import { garderPosition } from '@/lib/position';
import { exigerCompte, lireBrouillon } from '@/lib/compte';
import Retour from '@/components/Retour';
import { Camera, Check, ChevronRight, LocateFixed, MapPin, MapPinOff, PhoneCall, ShieldCheck, Store, X } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

const MAX_PHOTOS = 3;

export default function Service() {
  const slug = useParametre('slug');
  const metier = trouverMetier(slug);
  const [mode, setMode] = useState('choix'); // choix | ecrire
  // Retour de la connexion avec une demande en cours : on rouvre le formulaire
  useEffect(() => { try { if (sessionStorage.getItem(`yawilink-brouillon:${window.location.pathname}`)) setMode('ecrire'); } catch { /* rien */ } }, []);

  if (!metier) {
    return (
      <>
        <Retour href="/app" />
        <p className="vide"><T>Ce métier n'existe pas.</T> <Link href="/app"><T>Voir tous les métiers</T></Link></p>
      </>
    );
  }

  return (
    <>
      <div className="ligne">
        {mode === 'ecrire'
          ? <Retour onClick={() => setMode('choix')} />
          : <Retour href="/app" />}
        <div className="ligne" style={{ gap: 10 }}>
          <IconeMetier slug={metier.slug} taille={44} />
          <h1 style={{ fontSize: 22 }}><T>{metier.nom}</T></h1>
        </div>
      </div>

      {mode === 'choix' && <Choix metier={metier} onEcrire={() => setMode('ecrire')} />}
      {mode === 'ecrire' && <Formulaire metier={metier} />}
    </>
  );
}

function Choix({ metier, onEcrire }) {
  return (
    <>
      <p className="sous"><T>Comment voulez-vous nous expliquer votre besoin ?</T></p>

      {/* Option 1 : appel direct (recommandée) */}
      <a href={lienAppel()} className="option option-appel">
        <span className="option-badge"><T>Recommandé · le plus rapide</T></span>
        <span className="option-icone" aria-hidden><PhoneCall size={24} /></span>
        <span className="option-titre"><T>Appeler maintenant</T></span>
        <span className="option-texte">Un conseiller Yawilink vous répond 24h/24 et vous envoie le {metier.nom.toLowerCase()} le plus proche.</span>
        <span className="option-numero">{TELEPHONE_YAWILINK}</span>
      </a>

      {/* Option 2 : message + photo */}
      <button className="option option-ecrire" onClick={onEcrire}>
        <span className="option-icone" aria-hidden><Camera size={24} /></span>
        <span className="option-titre"><T>Écrire et envoyer une photo</T></span>
        <span className="option-texte"><T>Décrivez le problème, ajoutez une photo. Suivez ensuite chaque étape ici, dans l'application.</T></span>
      </button>

      {/* Option 3 : choisir soi-même sur la marketplace */}
      <Link href={`/prestataires?metier=${metier.slug}`} className="option option-ecrire" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <span className="option-icone" aria-hidden style={{ margin: 0 }}><Store size={24} /></span>
        <span className="pile" style={{ gap: 2, flex: 1 }}>
          <span className="option-titre" style={{ fontSize: 17 }}>Voir les {metier.nom.toLowerCase()}s</span>
          <span className="option-texte"><T>Comparez les profils, les prix et les réalisations, puis choisissez.</T></span>
        </span>
        <ChevronRight size={20} />
      </Link>

      <div className="info ligne" style={{ flexWrap: 'wrap', gap: '6px 14px' }}><span className="titre-icone"><ShieldCheck size={17} /> <T>Professionnels vérifiés</T></span><span className="titre-icone"><Check size={17} /> <T>Suivi dans votre compte</T></span></div>
    </>
  );
}

function Formulaire({ metier }) {
  const t = useT();
  const router = useRouter();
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

  // Demande commencée avant la connexion : on la retrouve
  useEffect(() => {
    const b = lireBrouillon();
    if (!b) return;
    setDescription(b.description || ''); setTelephone(b.telephone || ''); setNom(b.nom || ''); setRepere(b.repere || '');
  }, []);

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
      // 0. Il faut un compte Yawilink (le texte écrit est gardé pendant la connexion)
      await exigerCompte({ description, telephone, nom, repere });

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
      const { data: id, error } = await supabase.rpc('creer_requete', {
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
      router.push(`/mes-demandes/${id}`); // suivi en direct de la demande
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
        <label htmlFor="description"><T>1. Quel est le problème ?</T></label>
        <textarea id="description" rows={4} maxLength={2000} placeholder={t("Ex. : le moteur chauffe et de la fumée sort du capot")} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="puces">
          {metier.exemples.map((ex) => (
            <button type="button" key={ex} className="puce" onClick={() => ajouterExemple(ex)}>+ {ex}</button>
          ))}
        </div>
      </div>

      {/* 2. Photos */}
      <div className="champ">
        <label><T>2. Photo du problème</T> <span className="petit" style={{ fontWeight: 400 }}>(facultatif, {MAX_PHOTOS} max)</span></label>
        <div className="grille3">
          {photos.map((p, i) => (
            <div key={p.apercu} className="vignette">
              <img src={p.apercu} alt={`Photo ${i + 1}`} className="photo" />
              <button type="button" className="vignette-retirer" onClick={() => retirerPhoto(i)} aria-label={t("Retirer la photo")}><X size={16} /></button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button type="button" className="ajout-photo" onClick={() => champPhoto.current?.click()}>
              <Camera size={26} />
              <span><T>Prendre une photo</T></span>
            </button>
          )}
        </div>
        {/* capture="environment" ouvre directement l'appareil photo sur téléphone */}
        <input ref={champPhoto} type="file" accept="image/*" capture="environment" multiple hidden onChange={ajouterPhotos} />
      </div>

      {/* 3. Position */}
      <div className="champ">
        <label><T>3. Où êtes-vous ?</T></label>
        <div className={`position position-${position.etat}`}>
          {position.etat === 'attente' && <span className="titre-icone"><LocateFixed size={17} /> <T>Recherche de votre position…</T></span>}
          {position.etat === 'ok' && (
            <span className="titre-icone"><MapPin size={17} /> Position trouvée {position.precision > 0 && <span className="petit">(précision {position.precision < 1000 ? `${position.precision} m` : `${(position.precision / 1000).toFixed(1)} km`})</span>}</span>
          )}
          {position.etat === 'refuse' && (
            <span><MapPinOff size={17} className="ico-inline" /><T>Position non autorisée. Autorisez la localisation dans votre navigateur, ou écrivez votre repère ci-dessous.</T></span>
          )}
          {position.etat === 'indispo' && <span><MapPinOff size={17} className="ico-inline" /><T>Position introuvable. Écrivez votre quartier ou un repère ci-dessous.</T></span>}
          {position.etat !== 'ok' && position.etat !== 'attente' && (
            <button type="button" className="btn btn-blanc btn-petit" onClick={localiser}><T>Réessayer</T></button>
          )}
        </div>
        <input type="text" maxLength={300} placeholder={t("Quartier, repère : ex. Bambeto, près de la station Total")} value={repere} onChange={(e) => setRepere(e.target.value)} />
      </div>

      {/* 4. Contact */}
      <div className="champ">
        <label htmlFor="telephone"><T>4. Votre numéro (si on doit vous appeler)</T></label>
        <input id="telephone" type="tel" inputMode="tel" autoComplete="tel" placeholder="6XX XX XX XX" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
        <input type="text" autoComplete="name" placeholder={t("Votre prénom (facultatif)")} value={nom} onChange={(e) => setNom(e.target.value)} />
      </div>

      {erreur && <div className="erreur"><T>{erreur}</T></div>}

      <button type="submit" className="btn btn-vert" disabled={envoi}>
        <T>{envoi ? 'Envoi en cours…' : 'Envoyer ma demande'}</T>
      </button>
      <a href={lienAppel()} className="petit" style={{ textAlign: 'center' }}>Pressé ? Appelez-nous : {TELEPHONE_YAWILINK}</a>
    </form>
  );
}
