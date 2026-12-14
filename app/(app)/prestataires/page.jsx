'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase, initiales } from '@/lib/supabase';
import { formaterDistance } from '@/lib/position';
import Carte, { Legende } from '@/components/Carte';
import { Retour, Chevron, Bouclier } from '@/components/Icones';

function Liste() {
  const params = useSearchParams();
  const metier = params.get('metier');
  const commune = params.get('commune');
  const lat = params.get('lat') ? Number(params.get('lat')) : null;
  const lng = params.get('lng') ? Number(params.get('lng')) : null;
  const aPosition = lat != null && lng != null;
  const [titre, setTitre] = useState({ metier: '', commune: '' });
  const [liste, setListe] = useState(null);
  const [vue, setVue] = useState('liste');
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    async function charger() {
      const { data: m } = await supabase.from('metiers').select('nom').eq('slug', metier).maybeSingle();
      let lieu = aPosition ? 'Autour de vous' : 'Toutes les communes';
      if (commune) {
        const { data: c } = await supabase.from('communes').select('nom').eq('id', commune).maybeSingle();
        lieu = c?.nom || lieu;
      }
      setTitre({ metier: m?.nom || '', commune: lieu });
      if (!m) { setListe([]); return; }

      // Sans position : on prend le centre de Conakry, la distance n'est pas affichée
      const { data, error } = await supabase.rpc('prestataires_proches', {
        p_metier: metier,
        p_lat: aPosition ? lat : 9.59,
        p_lng: aPosition ? lng : -13.63,
        p_commune: commune ? Number(commune) : null,
      });
      if (error) setErreur(error.message);
      setListe(data || []);
    }
    charger();
  }, [metier, commune, lat, lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const points = (liste || []).map((p) => ({ lat: p.latitude, lng: p.longitude, type: 'presta', titre: p.nom, lien: `/p/${p.id}` }));
  if (aPosition) points.push({ lat, lng, type: 'moi', titre: 'Vous êtes ici' });

  return (
    <>
      <div className="ligne">
        <Link href={`/rechercher?metier=${metier || ''}`} className="retour" aria-label="Retour"><Retour /></Link>
        <div className="pile" style={{ gap: 2 }}>
          <h1 style={{ fontSize: 20 }}>{titre.metier}</h1>
          <span className="petit">{titre.commune} · prestataires vérifiés</span>
        </div>
      </div>
      <div className="onglets">
        <button className={`onglet ${vue === 'liste' ? 'on' : ''}`} onClick={() => setVue('liste')}>Liste</button>
        <button className={`onglet ${vue === 'carte' ? 'on' : ''}`} onClick={() => setVue('carte')}>Carte</button>
      </div>
      {erreur && <div className="erreur">{erreur}</div>}
      {liste === null && <p className="vide">Chargement…</p>}
      {liste?.length === 0 && <p className="vide">Aucun prestataire vérifié ici pour le moment.</p>}

      {vue === 'carte' && liste?.length > 0 && (
        <div className="pile">
          <Carte points={points} hauteur={420} />
          <Legende elements={aPosition ? [['presta', 'Prestataires'], ['moi', 'Vous']] : [['presta', 'Prestataires']]} />
          <p className="petit">Touchez un point pour voir le prestataire.</p>
        </div>
      )}

      {vue === 'liste' && liste?.map((p) => (
        <Link key={p.id} href={`/p/${p.id}${aPosition ? `?lat=${lat}&lng=${lng}` : ''}`} className="carte" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'inherit', padding: 14 }}>
          {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" /> : <div className="avatar">{initiales(p.nom)}</div>}
          <div className="pile" style={{ gap: 5, flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 16, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>{p.nom} {p.demo ? <span className="badge badge-demo">Exemple</span> : <span title="Vérifié" style={{ color: 'var(--vert)', display: 'inline-flex' }}><Bouclier taille={16} /></span>}</span>
            <span className="petit">{p.nb_avis ? <><span className="note">★ {p.note_moyenne}</span> · {p.nb_avis} avis</> : 'Nouveau · pas encore d\'avis'}</span>
            <span className="petit">{p.communes}</span>
          </div>
          {aPosition && p.distance_km != null
            ? <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--vert)', whiteSpace: 'nowrap' }}>{formaterDistance(p.distance_km)}</span>
            : <span className="petit" aria-hidden="true"><Chevron taille={18} /></span>}
        </Link>
      ))}
      <p className="petit" style={{ textAlign: 'center' }}>Seuls les prestataires validés par notre équipe apparaissent ici.</p>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="vide">Chargement…</p>}><Liste /></Suspense>;
}
