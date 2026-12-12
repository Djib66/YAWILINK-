'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { supabase, initiales } from '@/lib/supabase';

function Liste() {
  const params = useSearchParams();
  const metier = params.get('metier');
  const commune = params.get('commune');
  const [titre, setTitre] = useState({ metier: '', commune: '' });
  const [liste, setListe] = useState(null);

  useEffect(() => {
    async function charger() {
      const { data: m } = await supabase.from('metiers').select('id, nom').eq('slug', metier).single();
      let nomCommune = 'Toutes les communes';
      if (commune) {
        const { data: c } = await supabase.from('communes').select('nom').eq('id', commune).single();
        nomCommune = c?.nom || '';
      }
      setTitre({ metier: m?.nom || '', commune: nomCommune });
      if (!m) { setListe([]); return; }

      let req = supabase
        .from('prestataires')
        .select('id, nom, photo_url, note_moyenne, nb_avis, prestataire_communes!inner(commune_id, communes(nom))')
        .eq('statut', 'valide')
        .eq('metier_id', m.id)
        .order('note_moyenne', { ascending: false, nullsFirst: false });
      if (commune) req = req.eq('prestataire_communes.commune_id', commune);
      const { data } = await req;
      setListe(data || []);
    }
    charger();
  }, [metier, commune]);

  return (
    <>
      <div className="ligne">
        <Link href="/" className="retour" aria-label="Retour">‹</Link>
        <div className="pile" style={{ gap: 2 }}>
          <h1 style={{ fontSize: 20 }}>{titre.metier}</h1>
          <span className="petit">{titre.commune} · prestataires vérifiés</span>
        </div>
      </div>
      {liste === null && <p className="vide">Chargement…</p>}
      {liste?.length === 0 && <p className="vide">Aucun prestataire vérifié ici pour le moment.</p>}
      {liste?.map((p) => (
        <Link key={p.id} href={`/p/${p.id}`} className="carte" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, textDecoration: 'none', color: 'inherit', padding: 14 }}>
          {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" /> : <div className="avatar">{initiales(p.nom)}</div>}
          <div className="pile" style={{ gap: 5, flex: 1, minWidth: 0 }}>
            <span style={{ fontSize: 16, fontWeight: 600 }}>{p.nom} <span title="Vérifié" style={{ color: 'var(--vert)' }}>✔</span></span>
            <span className="petit">{p.nb_avis ? `★ ${p.note_moyenne} · ${p.nb_avis} avis` : 'Nouveau · pas encore d\'avis'}</span>
            <span className="petit">{p.prestataire_communes.map((z) => z.communes?.nom).join(', ')}</span>
          </div>
          <span className="petit" aria-hidden="true">›</span>
        </Link>
      ))}
      <p className="petit" style={{ textAlign: 'center' }}>Seuls les prestataires validés par notre équipe apparaissent ici.</p>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="vide">Chargement…</p>}><Liste /></Suspense>;
}
