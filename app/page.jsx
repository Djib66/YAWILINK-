'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Accueil() {
  const router = useRouter();
  const [metiers, setMetiers] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [metier, setMetier] = useState('');
  const [commune, setCommune] = useState('');

  useEffect(() => {
    supabase.from('metiers').select('slug, nom').eq('actif', true).order('id').then(({ data }) => setMetiers(data || []));
    supabase.from('communes').select('id, nom').order('nom').then(({ data }) => setCommunes(data || []));
  }, []);

  function chercher() {
    const q = new URLSearchParams({ metier });
    if (commune) q.set('commune', commune);
    router.push(`/prestataires?${q}`);
  }

  return (
    <>
      <div className="entete">
        <span className="logo">Yawilink</span>
        <span className="petit">Conakry</span>
      </div>
      <div className="pile" style={{ gap: 8 }}>
        <h1>Trouvez un pro vérifié près de chez vous</h1>
        <p className="sous">Sans créer de compte. Contact direct sur WhatsApp.</p>
      </div>
      <div className="pile">
        <h2 style={{ fontSize: 13 }}>1. De quoi avez-vous besoin ?</h2>
        <div className="grille2">
          {metiers.map((m) => (
            <button key={m.slug} className={`metier ${metier === m.slug ? 'actif' : ''}`} onClick={() => setMetier(m.slug)}>
              {m.nom}
            </button>
          ))}
        </div>
      </div>
      <div className="champ">
        <label htmlFor="commune">2. Votre commune</label>
        <select id="commune" value={commune} onChange={(e) => setCommune(e.target.value)}>
          <option value="">Toutes les communes</option>
          {communes.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
      </div>
      <button className="btn btn-noir" disabled={!metier} onClick={chercher}>Voir les prestataires</button>
      <div className="info">Chaque prestataire est vérifié (identité et travaux) avant d'apparaître. Les avis viennent uniquement de vrais clients.</div>
      <p className="petit" style={{ marginTop: 'auto', textAlign: 'center', fontSize: 14 }}>
        Vous êtes prestataire ? <Link href="/pro/connexion" style={{ fontWeight: 600 }}>Inscrivez-vous</Link>
      </p>
    </>
  );
}
