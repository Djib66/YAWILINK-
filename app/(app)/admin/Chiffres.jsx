'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Visites from './Visites';

// Onglet « Chiffres » : l'activité sur 14 jours, puis les visites du site
export default function Chiffres() {
  const [d, setD] = useState(null);

  useEffect(() => {
    (async () => {
      const debut = new Date(Date.now() - 13 * 24 * 3600 * 1000);
      debut.setHours(0, 0, 0, 0);
      const [rq, pr] = await Promise.all([
        supabase.from('requetes').select('created_at, statut, etape').gte('created_at', debut.toISOString()).limit(5000),
        supabase.from('prestataires').select('statut, note_moyenne, demo'),
      ]);
      const rs = rq.data || [];
      const jours = Array.from({ length: 14 }, (_, i) => { const j = new Date(debut); j.setDate(j.getDate() + i); return { j, n: 0 }; });
      rs.forEach((r) => {
        const t = new Date(r.created_at); t.setHours(0, 0, 0, 0);
        const i = Math.round((t - debut) / (24 * 3600 * 1000));
        if (jours[i]) jours[i].n += 1;
      });
      const valides = (pr.data || []).filter((p) => p.statut === 'valide' && !p.demo);
      const notes = valides.map((p) => Number(p.note_moyenne)).filter((n) => n > 0);
      setD({
        jours,
        total: rs.length,
        terminees: rs.filter((r) => r.statut === 'terminee' || r.etape === 'facturee').length,
        actifs: valides.length,
        note: notes.length ? (notes.reduce((a, b) => a + b, 0) / notes.length).toFixed(1).replace('.', ',') : '–',
      });
    })();
  }, []);

  const max = d ? Math.max(1, ...d.jours.map((j) => j.n)) : 1;
  return (
    <>
      <h1 className="adm-titre">Chiffres</h1>
      {!d ? <p className="vide">Chargement…</p> : (
        <>
          <div className="ck-chiffres">
            <div><b>{d.total}</b><span>Demandes sur 14 jours</span></div>
            <div><b>{d.terminees}</b><span>Terminées sur 14 jours</span></div>
            <div><b>{d.actifs}</b><span>Prestataires actifs</span></div>
            <div><b>{d.note}</b><span>Note moyenne</span></div>
          </div>
          <section className="carte">
            <h2 className="ck-h2">Demandes par jour</h2>
            <div className="ck-barres" role="img" aria-label={`Demandes par jour : ${d.jours.map((j) => j.n).join(', ')}`}>
              {d.jours.map((j) => (
                <span key={j.j.toISOString()} title={`${j.j.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} : ${j.n}`}>
                  <i style={{ height: `${Math.max(4, (j.n / max) * 100)}%` }} />
                  <small>{j.j.getDate()}</small>
                </span>
              ))}
            </div>
          </section>
        </>
      )}
      <Visites />
    </>
  );
}
