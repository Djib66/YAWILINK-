'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase, initiales } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { compresserImage } from '@/lib/images';
import { garderPosition, positionGardee, formaterDistance } from '@/lib/position';
import { presence } from '@/lib/marketplace';
import { exigerCompte, lireBrouillon } from '@/lib/compte';
import Retour from '@/components/Retour';
import { Camera, ChevronRight, LocateFixed, MapPin, MapPinOff, X, Zap } from 'lucide-react';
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
  const t = useT();
  const [liste, setListe] = useState(null);

  useEffect(() => {
    const moi = positionGardee();
    supabase.rpc('marketplace', { p_metier: metier.slug, p_lat: moi?.lat ?? null, p_lng: moi?.lng ?? null, p_commune: null, p_recherche: null })
      .then(({ data }) => setListe(data || []));
  }, [metier.slug]);

  const reels = (liste || []).filter((p) => !p.demo);
  const affiches = (reels.length ? reels : liste || []).slice(0, 12);

  return (
    <>
      {/* 1. Le plus rapide : on prévient les prestataires disponibles autour (comme un VTC) */}
      <button className="appel-vtc" onClick={onEcrire}>
        <span className="appel-vtc-titre"><Zap size={20} /> {t('Trouver un {metier} maintenant', { metier: metier.nom.toLowerCase() })}</span>
        <span className="appel-vtc-texte"><T>Décrivez votre besoin en une phrase : le plus proche disponible accepte et arrive.</T></span>
      </button>

      {/* 2. Ou choisir soi-même */}
      <p className="separateur"><span><T>ou choisissez vous-même</T></span></p>
      {liste === null && <p className="vide"><T>Chargement…</T></p>}
      {liste !== null && affiches.length === 0 && (
        <p className="vide">{t('Aucun {metier} inscrit pour le moment. Utilisez le bouton jaune : l\'équipe Yawilink vous trouve quelqu\'un.', { metier: metier.nom.toLowerCase() })}</p>
      )}
      <div className="pile" style={{ gap: 10 }}>
        {affiches.map((p) => {
          const info = presence(p.derniere_activite);
          return (
            <Link key={p.id} href={`/p/${p.id}`} className="carte presta-ligne">
              <span className="presta-photo">
                {p.photo_url ? <img src={p.photo_url} alt="" /> : initiales(p.nom)}
                {info.enLigne && p.disponible && <i className="point-en-ligne" aria-label={t('En ligne')} />}
              </span>
              <span className="pile" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                <b className="presta-nom">{p.nom}</b>
                <span className="petit">
                  {[p.nb_avis ? `★ ${Number(p.note_moyenne).toFixed(1)} (${p.nb_avis})` : t('Nouveau'),
                    p.distance_km != null ? formaterDistance(p.distance_km) : null,
                    t(info.cle, info.v)].filter(Boolean).join(' · ')}
                </span>
                <span className="presta-prix">{p.prix_min ? t('À partir de {prix}', { prix: `${Math.round(p.prix_min).toLocaleString('fr-FR')} GNF` }) : t('Sur devis')}</span>
                {p.demo && <span className="badge-exemple"><T>Profil exemple</T></span>}
              </span>
              <ChevronRight size={20} style={{ color: 'var(--gris)', flex: 'none' }} />
            </Link>
          );
        })}
      </div>
      {affiches.length > 0 && <Link className="lien-btn" style={{ alignSelf: 'center' }} href={`/prestataires?metier=${metier.slug}`}>{t('Voir tous les {metier}s sur la carte', { metier: metier.nom.toLowerCase() })}</Link>}

      <a href={lienAppel()} className="petit" style={{ textAlign: 'center' }}><T>Besoin d'aide ? Appelez Yawilink</T></a>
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

  // Demande commencée avant la connexion : on la retrouve. Sinon : nom et numéro du profil.
  useEffect(() => {
    const b = lireBrouillon();
    if (b) { setDescription(b.description || ''); setTelephone(b.telephone || ''); setNom(b.nom || ''); setRepere(b.repere || ''); return; }
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user || data.user.is_anonymous) return;
      const { data: pr } = await supabase.from('profils').select('nom, telephone').eq('user_id', data.user.id).maybeSingle();
      if (pr?.telephone) setTelephone((v) => v || pr.telephone);
      if (pr?.nom) setNom((v) => v || pr.nom);
    });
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
    setDescription((d) => (!d.trim() ? ex : d.includes(ex) ? d : `${d.trim()}. ${ex}`));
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
      // 3. Comme un VTC : on prévient tout de suite les prestataires disponibles autour
      await supabase.rpc('diffuser_requete', { p_id: id }); // si la base n'est pas à jour : erreur ignorée, l'équipe s'en occupe
      router.push(`/mes-demandes/${id}`); // recherche puis suivi en direct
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
        <label htmlFor="description"><T>Que se passe-t-il ?</T></label>
        <div className="puces">
          {metier.exemples.map((ex) => (
            <button type="button" key={ex} className={`puce ${description.includes(ex) ? 'on' : ''}`} onClick={() => ajouterExemple(ex)}><T>{ex}</T></button>
          ))}
        </div>
        <textarea id="description" rows={3} maxLength={2000} placeholder={t('Ou décrivez en quelques mots…')} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      {/* 2. Photos */}
      <div className="champ">
        <label><T>Photo</T> <span className="petit" style={{ fontWeight: 400 }}>(facultatif, {MAX_PHOTOS} max)</span></label>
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
        <label><T>Où êtes-vous ?</T></label>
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
        <label htmlFor="telephone"><T>Votre numéro</T></label>
        <input id="telephone" type="tel" inputMode="tel" autoComplete="tel" placeholder="6XX XX XX XX" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
        <input type="text" autoComplete="name" placeholder={t("Votre prénom (facultatif)")} value={nom} onChange={(e) => setNom(e.target.value)} />
      </div>

      {erreur && <div className="erreur"><T>{erreur}</T></div>}

      <button type="submit" className="btn btn-jaune" disabled={envoi}>
        {envoi ? t('Envoi en cours…') : t('Trouver un {metier}', { metier: metier.nom.toLowerCase() })}
      </button>
    </form>
  );
}
