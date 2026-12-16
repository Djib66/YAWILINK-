'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { demanderPosition, positionGardee } from '@/lib/position';
import { IconeMetier, Repere, Bouclier } from '@/components/Icones';
import Retour from '@/components/Retour';

function Recherche() {
  const router = useRouter();
  const params = useSearchParams();
  const [metiers, setMetiers] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [metier, setMetier] = useState(params.get('metier') || '');
  const [commune, setCommune] = useState('');
  const [position, setPosition] = useState(null);
  const [localisation, setLocalisation] = useState(''); // '' | 'attente' | message d'erreur

  async function localiser() {
    setLocalisation('attente');
    try { setPosition(await demanderPosition()); setLocalisation(''); }
    catch (e) { setLocalisation(e.message); }
  }

  useEffect(() => {
    setPosition(positionGardee());
    supabase.from('metiers').select('slug, nom').eq('actif', true).order('id').then(({ data }) => setMetiers(data || []));
    supabase.from('communes').select('id, nom').order('nom').then(({ data }) => setCommunes(data || []));
  }, []);

  function chercher() {
    const q = new URLSearchParams({ metier });
    if (commune) q.set('commune', commune);
    if (position) { q.set('lat', position.lat.toFixed(5)); q.set('lng', position.lng.toFixed(5)); }
    router.push(`/prestataires?${q}`);
  }

  return (
    <>
      <Retour secours="/app" />
      <div className="pile" style={{ gap: 8 }}>
        <h1>Trouvez un artisan vérifié près de vous</h1>
        <p className="sous">Sans inscription. Demande, suivi et facture dans l'application.</p>
      </div>
      <div className="pile">
        <h2 style={{ fontSize: 13 }}>1. De quoi avez-vous besoin ?</h2>
        <div className="grille2">
          {metiers.map((m) => (
            <button key={m.slug} className={`metier ${metier === m.slug ? 'actif' : ''}`} onClick={() => setMetier(m.slug)}>
              <span className="ico"><IconeMetier slug={m.slug} /></span>
              {m.nom}
            </button>
          ))}
        </div>
      </div>
      <div className="pile">
        <h2 style={{ fontSize: 13 }}>2. Où êtes-vous ?</h2>
        {position ? (
          <div className="info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span>Position trouvée : les pros les plus proches s'afficheront en premier.</span>
            <button className="btn btn-blanc btn-petit" style={{ width: 'auto' }} onClick={localiser}>Actualiser</button>
          </div>
        ) : (
          <button className="btn btn-blanc" disabled={localisation === 'attente'} onClick={localiser}>
            <Repere taille={20} />
            {localisation === 'attente' ? 'Recherche de votre position…' : 'Utiliser ma position'}
          </button>
        )}
        {localisation && localisation !== 'attente' && <div className="erreur">{localisation}</div>}
      </div>
      <div className="champ">
        <label htmlFor="commune">{position ? 'Limiter à une commune (facultatif)' : 'Ou choisissez votre commune'}</label>
        <select id="commune" value={commune} onChange={(e) => setCommune(e.target.value)}>
          <option value="">Toutes les communes</option>
          {communes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
      </div>
      <button className="btn btn-noir" disabled={!metier} onClick={chercher}>Voir les prestataires</button>
      <div className="info" style={{ display: 'flex', gap: 10 }}><Bouclier taille={20} style={{ flex: 'none' }} /><span>Chaque prestataire est vérifié (identité et travaux) avant d'apparaître. Les avis viennent uniquement de vrais clients.</span></div>
      <p className="petit" style={{ marginTop: 'auto', textAlign: 'center', fontSize: 14 }}>
        Vous êtes prestataire ? <Link href="/connexion?type=prestataire" style={{ fontWeight: 600 }}>Inscrivez-vous</Link>
      </p>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="vide">Chargement…</p>}><Recherche /></Suspense>;
}
