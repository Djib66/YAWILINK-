'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Star, CalendarClock, MapPin, Clock, Siren, MessageCircle, Phone, Navigation, X, Images, ChevronRight } from 'lucide-react';
import { supabase, initiales } from '@/lib/supabase';
import { exigerCompte, lireBrouillon } from '@/lib/compte';
import { lienAppel } from '@/lib/config';
import { positionGardee, distanceKm, formaterDistance } from '@/lib/position';
import { presence, prixService } from '@/lib/marketplace';
import Carte, { Legende } from '@/components/Carte';
import Retour from '@/components/Retour';
import IconeMetier from '@/components/IconeMetier';
import { BadgesVerification, TypeCompte, Presence, BadgeCertifie } from '@/components/Badges';
import { T, useT } from '@/lib/affichage';

const CHAMPS = 'id, nom, photo_url, note_moyenne, nb_avis, nb_terminees, statut, latitude, longitude, adresse, demo, created_at, metiers(nom, slug), prestataire_communes(communes(nom))';
const CHAMPS_2026 = `${CHAMPS}, bio, type_compte, entreprise_nom, annees_experience, horaires, intervient_urgence, disponible, derniere_activite, verif_identite, verif_entreprise, verif_competences`;

export default function Profil() {
  const t = useT();
  const id = useParametre('id');
  const router = useRouter();
  const formulaire = useRef(null);
  const [p, setP] = useState(null);
  const [introuvable, setIntrouvable] = useState(false);
  const [services, setServices] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [avis, setAvis] = useState([]);
  const [vue, setVue] = useState(null);
  const [tel, setTel] = useState('');
  const [besoin, setBesoin] = useState('');
  const [repere, setRepere] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [moi, setMoi] = useState(null);

  // Demande commencée avant la connexion : on la retrouve
  useEffect(() => {
    const b = lireBrouillon();
    if (b) { setBesoin(b.besoin || ''); setTel(b.tel || ''); setRepere(b.repere || ''); }
  }, []);

  useEffect(() => {
    setMoi(positionGardee());
    (async () => {
      let r = await supabase.from('prestataires').select(`${CHAMPS_2026}, certifie`).eq('id', id).eq('statut', 'valide').maybeSingle();
      if (r.error) r = await supabase.from('prestataires').select(CHAMPS_2026).eq('id', id).eq('statut', 'valide').maybeSingle(); // avant la mise à jour 0010
      if (r.error) r = await supabase.from('prestataires').select(CHAMPS).eq('id', id).eq('statut', 'valide').maybeSingle(); // base pas encore mise à jour
      if (r.data) setP(r.data); else setIntrouvable(true);
    })();
    supabase.from('services_prestataire').select('*').eq('prestataire_id', id).order('position')
      .then(({ data }) => setServices(data || []));
    supabase.from('photos_travaux').select('*').eq('prestataire_id', id).order('created_at', { ascending: false })
      .then(({ data }) => setPhotos(data || []));
    supabase.from('avis').select('id, note, commentaire, created_at').eq('prestataire_id', id)
      .order('created_at', { ascending: false }).limit(20)
      .then(({ data }) => setAvis(data || []));
  }, [id]);

  async function contacter() {
    setErreur('');
    const numero = tel.replace(/[^\d+]/g, '');
    if (besoin.trim().length < 3) { setErreur('Décrivez votre besoin.'); return; }
    if (numero.replace('+', '').length < 8) { setErreur('Indiquez votre numéro de téléphone.'); return; }
    if (!moi && repere.trim().length < 3) { setErreur('Indiquez votre quartier ou un repère.'); return; }
    setEnvoi(true);
    try {
      await exigerCompte({ besoin, tel, repere });
      const { data: idDemande, error } = await supabase.rpc('creer_requete', {
        p_metier: p.metiers?.slug, p_description: besoin.trim(), p_telephone: numero,
        p_latitude: moi?.lat ?? null, p_longitude: moi?.lng ?? null, p_repere: repere.trim() || null,
        p_prestataire_id: id,
      });
      if (error) throw new Error(error.message);
      router.push(`/mes-demandes/${idDemande}`);
    } catch (e) { setErreur(e.message); setEnvoi(false); }
  }

  function demanderService(s) {
    setBesoin((b) => (b.trim() ? b : `${s.titre} : `));
    formulaire.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (introuvable) return <><Retour secours="/prestataires" /><p className="vide"><T>Ce prestataire n'est pas disponible.</T></p></>;
  if (!p) return <p className="vide"><T>Chargement…</T></p>;
  const aLieu = p.latitude != null && p.longitude != null;
  const distance = aLieu && moi ? distanceKm(moi, { lat: p.latitude, lng: p.longitude }) : null;
  const pres = presence(p.derniere_activite);
  const anciennete = new Date(p.created_at).toLocaleDateString(t('fr-FR'), { month: 'long', year: 'numeric' });

  return (
    <>
      <Retour secours="/prestataires" />
      {p.demo && <div className="alerte-demo"><b><T>Profil exemple.</T></b> <T>Ce prestataire sert à montrer le fonctionnement de Yawilink : il ne reçoit pas de demandes.</T></div>}

      {/* En-tête du profil */}
      <section className="carte profil-tete">
        <div className="profil-couverture" />
        <div className="profil-corps">
          <div className="entete" style={{ alignItems: 'flex-end' }}>
            {p.photo_url ? <img src={p.photo_url} alt={p.nom} className="profil-photo" /> : <div className="profil-photo">{initiales(p.nom)}</div>}
            {'derniere_activite' in p && <Presence derniere={p.derniere_activite} disponible={p.disponible} info={pres} />}
          </div>
          <div className="pile" style={{ gap: 4 }}>
            <h1 style={{ fontSize: 24 }}>{p.nom}{p.certifie && <BadgeCertifie taille={22} />}</h1>
            <span className="ligne" style={{ gap: 8, fontSize: 15, fontWeight: 600, color: 'var(--encre)' }}>
              <IconeMetier slug={p.metiers?.slug} taille={26} /> <T>{p.metiers?.nom}</T>
              {distance != null && <span className="petit" style={{ color: 'var(--vert)', fontWeight: 600 }}>· {t('{d} de vous', { d: formaterDistance(distance) })}</span>}
            </span>
            {'type_compte' in p && <TypeCompte p={p} />}
          </div>
          <BadgesVerification p={p} />
          <div className="chiffres">
            <div><b>{p.nb_avis ? <><Star size={16} fill="#B07F00" color="#B07F00" /> {p.note_moyenne}</> : '—'}</b><span>{p.nb_avis ? t('{n} avis', { n: p.nb_avis }) : t('Pas encore noté')}</span></div>
            <div><b>{p.nb_terminees || 0}</b><span><T>interventions</T></span></div>
            <div><b>{p.annees_experience != null ? t(p.annees_experience > 1 ? '{n} ans' : '{n} an', { n: p.annees_experience }) : '—'}</b><span><T>d'expérience</T></span></div>
          </div>
        </div>
      </section>

      {/* Présentation */}
      {(p.bio || p.horaires || p.intervient_urgence) && (
        <section className="carte">
          <h2><T>Présentation</T></h2>
          {p.bio && <p style={{ fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-line' }}>{p.bio}</p>}
          <div className="pile" style={{ gap: 8 }}>
            {p.horaires && <span className="petit titre-icone" style={{ fontSize: 14 }}><Clock size={16} /> {p.horaires}</span>}
            {p.intervient_urgence && <span className="petit titre-icone" style={{ fontSize: 14 }}><Siren size={16} /> <T>Intervient en urgence, y compris le soir</T></span>}
            <span className="petit titre-icone" style={{ fontSize: 14 }}><CalendarClock size={16} /> {t('Sur Yawilink depuis {date}', { date: anciennete })}</span>
          </div>
        </section>
      )}

      {/* Services et prix */}
      <section className="carte">
        <div className="section-titre-app"><h2><T>Services proposés</T></h2>{services.length > 0 && <span className="petit">{services.length}</span>}</div>
        {services.length === 0 && <p className="petit"><T>Ce prestataire n'a pas encore détaillé ses services. Décrivez votre besoin, il vous fera un devis.</T></p>}
        {services.map((s) => (
          <button key={s.id} type="button" className="service-ligne" onClick={() => demanderService(s)}
            style={{ font: 'inherit', background: 'none', border: 'none', borderTop: '1px solid var(--bord)', width: '100%', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
            <span className="pile" style={{ gap: 3 }}>
              <b>{s.titre}</b>
              {s.description && <span className="petit">{s.description}</span>}
              {s.duree && <span className="petit titre-icone"><Clock size={13} /> {s.duree}</span>}
            </span>
            <span className="service-prix">{prixService(s)}<br /><span className="petit" style={{ fontWeight: 600, color: 'var(--vert)' }}><T>Demander</T> <ChevronRight size={13} style={{ verticalAlign: -2 }} /></span></span>
          </button>
        ))}
        {services.length > 0 && <p className="petit" style={{ fontSize: 12 }}><T>Prix indicatifs. Le prix final est fixé après le diagnostic sur place, puis vérifié par Yawilink avant votre accord.</T></p>}
      </section>

      {/* Réalisations */}
      <section className="pile">
        <div className="section-titre-app"><h2 className="titre-icone"><Images size={18} /> <T>Réalisations</T></h2>{photos.length > 0 && <span className="petit">{photos.length} photo{photos.length > 1 ? 's' : ''}</span>}</div>
        {photos.length === 0 && <p className="petit"><T>Pas encore de photo de chantier.</T></p>}
        <div className="galerie">
          {photos.map((ph) => (
            <button key={ph.id} type="button" className="realisation" onClick={() => setVue(ph)} style={{ position: 'relative' }}>
              <img src={ph.url} alt={ph.titre || 'Travail réalisé'} loading="lazy" />
              {ph.avant_url && <span className="badge" style={{ position: 'absolute', top: 8, left: 8, padding: '3px 8px' }}><T>Avant / après</T></span>}
              {ph.titre && <span>{ph.titre}</span>}
            </button>
          ))}
        </div>
      </section>

      {/* Zones et carte */}
      <section className="carte">
        <h2><T>Où il intervient</T></h2>
        <span className="petit titre-icone" style={{ fontSize: 14 }}><MapPin size={16} /> {p.prestataire_communes.map((z) => z.communes?.nom).join(', ') || 'Conakry'}</span>
        {aLieu && (
          <>
            {p.adresse && <span className="petit" style={{ fontSize: 14 }}>Atelier : {p.adresse}</span>}
            <Carte hauteur={200} points={[{ lat: p.latitude, lng: p.longitude, type: 'presta', titre: p.nom }, ...(moi ? [{ ...moi, type: 'moi', titre: 'Vous' }] : [])]} />
            {moi && <Legende elements={[['presta', p.nom], ['moi', 'Vous']]} />}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer" className="btn btn-blanc btn-petit"><Navigation size={18} /> <T>Itinéraire jusqu'à l'atelier</T></a>
          </>
        )}
      </section>

      {/* Avis */}
      <section className="pile">
        <div className="section-titre-app"><h2><T>Avis des clients</T></h2>{p.nb_avis > 0 && <span className="note-etoiles"><Star size={15} /> {p.note_moyenne} · {p.nb_avis}</span>}</div>
        {avis.length === 0 && <p className="petit"><T>Aucun avis pour le moment. Les avis viennent uniquement de clients qui ont eu une intervention par Yawilink.</T></p>}
        {avis.map((a) => (
          <div key={a.id} className="carte" style={{ gap: 6, padding: 14 }}>
            <span className="entete">
              <span className="note-etoiles">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={15} style={n > a.note ? { fill: 'none', opacity: .35 } : undefined} />)}</span>
              <span className="petit">{new Date(a.created_at).toLocaleDateString('fr-FR')}</span>
            </span>
            {a.commentaire && <p style={{ fontSize: 14.5 }}>{a.commentaire}</p>}
            <span className="petit" style={{ fontSize: 12 }}><T>Client vérifié · intervention Yawilink</T></span>
          </div>
        ))}
      </section>

      {/* Demande directe */}
      <section className="carte" id="contacter" ref={formulaire} style={{ gap: 14, scrollMarginTop: 80 }}>
        <h2><T>Demander une intervention</T></h2>
        <div className="champ">
          <label htmlFor="besoin"><T>Votre besoin</T></label>
          <textarea id="besoin" rows={3} placeholder={t("Décrivez la panne ou le travail en quelques mots")} value={besoin} onChange={(e) => setBesoin(e.target.value)} />
        </div>
        {!moi && (
          <div className="champ">
            <label htmlFor="repere"><T>Où êtes-vous ?</T></label>
            <input id="repere" type="text" placeholder={t("Quartier, repère")} value={repere} onChange={(e) => setRepere(e.target.value)} />
          </div>
        )}
        <div className="champ">
          <label htmlFor="tel"><T>Votre numéro de téléphone</T></label>
          <input id="tel" type="tel" inputMode="tel" placeholder="6XX XX XX XX" value={tel} onChange={(e) => setTel(e.target.value)} />
        </div>
        {erreur && <div className="erreur"><T>{erreur}</T></div>}
        <button className="btn btn-vert" disabled={envoi || p.demo || p.disponible === false} onClick={contacter}>
          <MessageCircle size={20} /> {envoi ? t('Envoi…') : p.disponible === false ? t('Indisponible pour le moment') : t('Envoyer ma demande à {nom}', { nom: p.nom.split(' ')[0] })}
        </button>
        <a className="btn btn-blanc" href={lienAppel()}><Phone size={20} /> <T>Appeler Yawilink 24h/24</T></a>
        <p className="petit" style={{ fontSize: 12 }}><T>Vous suivez ensuite chaque étape dans l'application : acceptation, trajet, devis validé par Yawilink, facture et messages.</T></p>
      </section>

      {vue && (
        <div className="visionneuse" role="dialog" aria-modal="true" onClick={() => setVue(null)}>
          <button className="fermer" onClick={() => setVue(null)} aria-label={t("Fermer")}><X size={22} /></button>
          {vue.avant_url
            ? <div className="duo" onClick={(e) => e.stopPropagation()}>
                <figure style={{ margin: 0 }}><img src={vue.avant_url} alt="Avant" /><figcaption><T>Avant</T></figcaption></figure>
                <figure style={{ margin: 0 }}><img src={vue.url} alt="Après" /><figcaption><T>Après</T></figcaption></figure>
              </div>
            : <img src={vue.url} alt={vue.titre || 'Réalisation'} onClick={(e) => e.stopPropagation()} />}
          {vue.titre && <b style={{ fontSize: 17 }}>{vue.titre}</b>}
          {vue.description && <p style={{ maxWidth: 600, textAlign: 'center', opacity: .85 }}>{vue.description}</p>}
        </div>
      )}
    </>
  );
}
