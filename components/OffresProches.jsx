'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { formaterDistance } from '@/lib/position';
import IconeMetier from '@/components/IconeMetier';
import { Camera, MapPin, Radio } from 'lucide-react';

const depuis = (d) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  return min < 1 ? 'à l\'instant' : min < 60 ? `il y a ${min} min` : `il y a ${Math.floor(min / 60)} h`;
};

// Espace prestataire : demandes des clients proches, envoyées à plusieurs prestataires.
// Le premier qui accepte prend la mission (comme un chauffeur VTC).
export default function OffresProches({ prestataireId }) {
  const router = useRouter();
  const [offres, setOffres] = useState(null);
  const [envoi, setEnvoi] = useState('');
  const [message, setMessage] = useState('');
  const vues = useRef(new Set());
  const [cible, setCible] = useState(null);

  async function charger() {
    const { data, error } = await supabase.rpc('mes_offres');
    if (error) { setOffres([]); return; } // base pas encore à jour (0014)
    setOffres(data || []);
    // Le client voit « a vu votre demande »
    (data || []).filter((o) => !o.vue && !vues.current.has(o.requete_id)).forEach((o) => {
      vues.current.add(o.requete_id);
      supabase.rpc('voir_offre', { p_id: o.requete_id });
    });
  }

  useEffect(() => {
    setCible(new URLSearchParams(window.location.search).get('offre'));
    charger();
    const canal = supabase.channel(`offres-${prestataireId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'offres_mission', filter: `prestataire_id=eq.${prestataireId}` }, () => charger())
      .subscribe();
    const minuterie = setInterval(charger, 20000); // et pour retirer celles déjà prises par un autre
    return () => { supabase.removeChannel(canal); clearInterval(minuterie); };
  }, [prestataireId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function accepter(id) {
    setEnvoi(id); setMessage('');
    const { error } = await supabase.rpc('prendre_offre', { p_id: id });
    setEnvoi('');
    if (error) { setMessage(error.message); charger(); return; }
    router.push(`/pro/mission/${id}`);
  }

  async function ignorer(id) {
    setOffres((o) => o.filter((x) => x.requete_id !== id));
    await supabase.rpc('ignorer_offre', { p_id: id });
  }

  if (!offres || (offres.length === 0 && !message)) return null;

  return (
    <section className="pile" style={{ gap: 10 }}>
      <h2 className="titre-icone" style={{ fontSize: 19 }}><Radio size={19} /> Demandes près de vous</h2>
      {message && <div className="erreur">{message}</div>}
      {offres.map((o) => (
        <div key={o.requete_id} className={`carte offre ${cible === o.requete_id ? 'offre-cible' : ''}`}>
          <div className="entete">
            <span className="titre-icone" style={{ fontWeight: 700 }}><IconeMetier slug={o.metier_slug} taille={30} /> {o.metier}</span>
            <span className="petit" style={{ fontSize: 12 }}>{depuis(o.created_at)}</span>
          </div>
          <b style={{ fontSize: 15.5 }}>{o.description}</b>
          <span className="petit titre-icone" style={{ gap: 10, flexWrap: 'wrap' }}>
            {o.distance_km != null && <span className="titre-icone"><MapPin size={15} /> {formaterDistance(o.distance_km)}</span>}
            {o.repere && <span>{o.repere}</span>}
            {o.nb_photos > 0 && <span className="titre-icone"><Camera size={15} /> {o.nb_photos} photo{o.nb_photos > 1 ? 's' : ''}</span>}
          </span>
          <div className="ligne" style={{ gap: 8 }}>
            <button className="btn btn-vert" style={{ flex: 2 }} disabled={envoi === o.requete_id} onClick={() => accepter(o.requete_id)}>{envoi === o.requete_id ? 'Un instant…' : 'Accepter'}</button>
            <button className="btn btn-blanc" style={{ flex: 1 }} onClick={() => ignorer(o.requete_id)}>Ignorer</button>
          </div>
          <span className="petit" style={{ fontSize: 12 }}>Le premier prestataire qui accepte prend la demande.</span>
        </div>
      ))}
    </section>
  );
}
