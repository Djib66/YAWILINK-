'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const LIBELLES = { nouvelle: 'Nouvelle', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };

// Demandes envoyées directement aux prestataires avant la nouvelle version de l'application
export default function Anciennes() {
  const [demandes, setDemandes] = useState(null);
  useEffect(() => {
    supabase.from('demandes')
      .select('id, besoin, statut, created_at, prestataires(nom, metiers(nom))')
      .order('created_at', { ascending: false }).limit(100)
      .then(({ data }) => setDemandes(data || []));
  }, []);

  if (demandes === null) return <p className="vide">Chargement…</p>;
  return (
    <>
      <p className="petit">Demandes envoyées directement aux prestataires avant la nouvelle version de l'application.</p>
      {demandes.length === 0 && <p className="vide">Aucune demande.</p>}
      {demandes.map((d) => (
        <div key={d.id} className="carte" style={{ gap: 8 }}>
          <div className="entete">
            <span className={`etat etat-${d.statut}`}>{LIBELLES[d.statut]}</span>
            <span className="petit" style={{ fontSize: 12 }}>{new Date(d.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
          </div>
          <b style={{ fontSize: 14 }}>{d.prestataires?.nom} · {d.prestataires?.metiers?.nom}</b>
          <p style={{ fontSize: 14 }}>{d.besoin}</p>
        </div>
      ))}
    </>
  );
}
