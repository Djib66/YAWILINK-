'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { distanceKm, formaterDistance } from '@/lib/position';
import Carte, { Legende } from '@/components/Carte';
import Retour from '@/components/Retour';

// Ancien suivi des demandes directes (table demandes). Les nouvelles demandes se suivent dans /mes-demandes/[id].
export default function Suivi() {
  const token = useParametre('token');
  const [s, setS] = useState(undefined);

  useEffect(() => {
    let actif = true;
    async function lire() {
      const { data } = await supabase.rpc('lire_suivi', { p_token: token });
      if (actif) setS(data?.[0] || null);
    }
    lire();
    const minuteur = setInterval(lire, 10000);
    return () => { actif = false; clearInterval(minuteur); };
  }, [token]);

  const entete = null;
  if (s === undefined) return <p className="vide">Chargement…</p>;
  if (s === null) return <>{entete}<p className="vide">Ce lien n'est pas valide.</p></>;

  if (s.statut === 'terminee') {
    return (
      <>
        {entete}
        <h1>Intervention terminée</h1>
        <p className="sous">Merci d'avoir fait appel à {s.prestataire_nom}.</p>
        <Link href={`/avis/${token}`} className="btn btn-vert">Donner mon avis</Link>
      </>
    );
  }

  const presta = s.actif && s.lat != null ? { lat: s.lat, lng: s.lng } : null;
  const client = s.client_lat != null ? { lat: s.client_lat, lng: s.client_lng } : null;
  const points = [];
  if (presta) points.push({ ...presta, type: 'presta', titre: s.prestataire_nom });
  if (client) points.push({ ...client, type: 'client', titre: 'Vous' });
  const minutes = s.maj ? Math.round((Date.now() - new Date(s.maj).getTime()) / 60000) : null;

  return (
    <>
      <Retour secours="/app" />
      {entete}
      <div className="pile" style={{ gap: 8 }}>
        <h1>{presta ? `${s.prestataire_nom} est en route` : `Suivi de ${s.prestataire_nom}`}</h1>
        {presta && client && <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--vert)' }}>{formaterDistance(distanceKm(presta, client))} de vous</p>}
        <p className="sous">
          {presta
            ? `Position mise à jour ${minutes <= 0 ? 'à l\'instant' : `il y a ${minutes} min`}. La carte s'actualise toute seule.`
            : 'Le suivi en direct n\'est pas actif pour le moment. Cette page s\'actualisera dès que le prestataire sera en route.'}
        </p>
      </div>
      {points.length > 0 && (
        <>
          <Carte points={points} hauteur={380} />
          <Legende elements={[...(presta ? [['presta', s.prestataire_nom]] : []), ...(client ? [['client', 'Vous']] : [])]} />
        </>
      )}
      <p className="petit" style={{ textAlign: 'center', fontSize: 12 }}>Distance à vol d'oiseau. Le suivi s'arrête à la fin de l'intervention.</p>
    </>
  );
}
