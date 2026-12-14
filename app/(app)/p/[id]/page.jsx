'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase, lienWhatsApp, initiales } from '@/lib/supabase';
import { positionGardee, distanceKm, formaterDistance } from '@/lib/position';
import Carte, { Legende } from '@/components/Carte';
import { Retour, Bouclier, Bulle, Telephone, Route } from '@/components/Icones';

export default function Profil() {
  const { id } = useParams();
  const router = useRouter();
  const [p, setP] = useState(null);
  const [introuvable, setIntrouvable] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [avis, setAvis] = useState([]);
  const [tel, setTel] = useState('');
  const [besoin, setBesoin] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [moi, setMoi] = useState(null);

  useEffect(() => {
    setMoi(positionGardee());
    supabase.from('prestataires')
      .select('id, nom, whatsapp, photo_url, note_moyenne, nb_avis, nb_terminees, statut, latitude, longitude, adresse, demo, metiers(nom), prestataire_communes(communes(nom))')
      .eq('id', id).eq('statut', 'valide').maybeSingle()
      .then(({ data }) => (data ? setP(data) : setIntrouvable(true)));
    supabase.from('photos_travaux').select('id, url').eq('prestataire_id', id).order('created_at')
      .then(({ data }) => setPhotos(data || []));
    supabase.from('avis').select('id, note, commentaire, created_at').eq('prestataire_id', id)
      .order('created_at', { ascending: false }).limit(20)
      .then(({ data }) => setAvis(data || []));
  }, [id]);

  async function contacter() {
    setErreur('');
    if (!tel.trim() || besoin.trim().length < 3) { setErreur('Indiquez votre numéro et votre besoin.'); return; }
    setEnvoi(true);
    const { error } = await supabase.rpc('creer_demande', { p_prestataire_id: id, p_telephone: tel.trim(), p_besoin: besoin.trim(), p_lat: moi?.lat ?? null, p_lng: moi?.lng ?? null });
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    window.location.href = lienWhatsApp(p.whatsapp, `Bonjour, je vous contacte via Yawilink.\n\n${besoin.trim()}`);
  }

  if (introuvable) return <p className="vide">Ce prestataire n'est pas disponible.</p>;
  if (!p) return <p className="vide">Chargement…</p>;
  const aLieu = p.latitude != null && p.longitude != null;
  const distance = aLieu && moi ? distanceKm(moi, { lat: p.latitude, lng: p.longitude }) : null;

  return (
    <>
      <button className="retour" aria-label="Retour" onClick={() => router.back()}><Retour /></button>
      {p.demo && <div className="alerte-demo"><b>Profil exemple.</b> Ce prestataire sert à montrer le fonctionnement de Yawilink : il ne reçoit pas de demandes.</div>}
      <div className="ligne" style={{ gap: 16 }}>
        {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" style={{ width: 84, height: 84 }} /> : <div className="avatar" style={{ width: 84, height: 84 }}>{initiales(p.nom)}</div>}
        <div className="pile" style={{ gap: 6 }}>
          <h1 style={{ fontSize: 22 }}>{p.nom}</h1>
          {p.demo ? <span className="badge badge-demo">Profil exemple</span> : <span className="badge"><Bouclier taille={14} /> Prestataire vérifié</span>}
          <span className="petit">{p.nb_avis ? <><span className="note">★ {p.note_moyenne}</span> · {p.nb_avis} avis</> : 'Pas encore d\'avis'}</span>
          {distance != null && <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--vert)' }}>{formaterDistance(distance)} de vous</span>}
        </div>
      </div>
      <div className="carte">
        <div className="entete" style={{ fontSize: 14 }}><span className="petit" style={{ fontSize: 14 }}>Métier</span><b>{p.metiers?.nom}</b></div>
        <div className="entete" style={{ fontSize: 14 }}><span className="petit" style={{ fontSize: 14 }}>Zones couvertes</span><b style={{ textAlign: 'right' }}>{p.prestataire_communes.map((z) => z.communes?.nom).join(', ')}</b></div>
        <div className="entete" style={{ fontSize: 14 }}><span className="petit" style={{ fontSize: 14 }}>Interventions</span><b>{p.nb_terminees} terminées</b></div>
      </div>
      {aLieu && (
        <div className="pile">
          <h2>Où le trouver</h2>
          {p.adresse && <p className="petit" style={{ fontSize: 14 }}>{p.adresse}</p>}
          <Carte hauteur={220} points={[{ lat: p.latitude, lng: p.longitude, type: 'presta', titre: p.nom }, ...(moi ? [{ ...moi, type: 'moi', titre: 'Vous' }] : [])]} />
          {moi && <Legende elements={[['presta', p.nom], ['moi', 'Vous']]} />}
          <a href={`https://www.openstreetmap.org/directions?route=${moi ? `${moi.lat},${moi.lng}` : ''};${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer" className="btn btn-blanc btn-petit"><Route taille={18} /> Itinéraire</a>
        </div>
      )}
      {photos.length > 0 && (
        <div className="pile">
          <h2>Photos des travaux</h2>
          <div className="grille3">{photos.map((ph) => <img key={ph.id} src={ph.url} alt="Travail réalisé" className="photo" />)}</div>
        </div>
      )}
      <div className="carte" style={{ gap: 14 }}>
        <h2>Contacter ce prestataire</h2>
        <div className="champ">
          <label htmlFor="tel">Votre numéro WhatsApp</label>
          <input id="tel" type="tel" inputMode="tel" placeholder="+224" value={tel} onChange={(e) => setTel(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="besoin">Votre besoin</label>
          <textarea id="besoin" rows={3} placeholder="Décrivez la panne ou le travail en quelques mots" value={besoin} onChange={(e) => setBesoin(e.target.value)} />
        </div>
        {erreur && <div className="erreur">{erreur}</div>}
        <button className="btn btn-vert" disabled={envoi || p.demo} onClick={contacter}><Bulle taille={20} /> {envoi ? 'Envoi…' : 'Envoyer sur WhatsApp'}</button>
        {!p.demo && <a className="btn btn-blanc" href={`tel:${p.whatsapp}`}><Telephone taille={20} /> Appeler</a>}
        <p className="petit" style={{ fontSize: 12 }}>Votre numéro sert uniquement à recevoir la réponse et le lien pour laisser un avis.</p>
      </div>
      <div className="pile">
        <h2>Avis des clients</h2>
        {avis.length === 0 && <p className="petit">Aucun avis pour le moment.</p>}
        {avis.map((a) => (
          <div key={a.id} className="carte" style={{ gap: 6, padding: 14 }}>
            <b style={{ fontSize: 13 }}>{'★'.repeat(a.note)}{'☆'.repeat(5 - a.note)} <span className="petit" style={{ fontWeight: 400 }}>· {new Date(a.created_at).toLocaleDateString('fr-FR')}</span></b>
            {a.commentaire && <p style={{ fontSize: 14 }}>{a.commentaire}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
