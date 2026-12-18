'use client';
import { useEffect, useState } from 'react';
import { supabase, lienWhatsApp } from '@/lib/supabase';

// Réclamations des clients (anciennes demandes directes et missions : même affichage)
export default function Plaintes({ onCompte }) {
  const [plaintes, setPlaintes] = useState(null);

  async function charger() {
    const { data } = await supabase.from('plaintes')
      .select('id, message, traitee, created_at, demandes(besoin, client_telephone, prestataires(id, nom, statut)), requetes(description, client_telephone, prestataires(id, nom, statut))')
      .order('created_at', { ascending: false });
    const ps = (data || []).map((x) => ({ ...x, demandes: x.demandes || (x.requetes && { besoin: x.requetes.description, client_telephone: x.requetes.client_telephone, prestataires: x.requetes.prestataires }) }));
    setPlaintes(ps);
    onCompte?.(ps.filter((p) => !p.traitee).length);
  }
  useEffect(() => { charger(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function suspendre(prestaId) {
    if (!confirm('Suspendre ce prestataire ? Il ne sera plus visible.')) return;
    await supabase.from('prestataires').update({ statut: 'suspendu' }).eq('id', prestaId);
    charger();
  }

  async function traiter(pl) {
    await supabase.from('plaintes').update({ traitee: true }).eq('id', pl.id);
    charger();
  }

  if (plaintes === null) return <p className="vide">Chargement…</p>;
  return (
    <>
      {plaintes.length === 0 && <p className="vide">Aucune réclamation.</p>}
      {plaintes.map((pl) => (
        <div key={pl.id} className="carte" style={{ opacity: pl.traitee ? 0.6 : 1 }}>
          <div className="entete">
            <b style={{ fontSize: 15 }}>{pl.demandes?.prestataires?.nom}</b>
            <span className="petit" style={{ fontSize: 12 }}>{new Date(pl.created_at).toLocaleDateString('fr-FR')}</span>
          </div>
          <p style={{ fontSize: 14 }}>{pl.message}</p>
          <span className="petit">Demande : {pl.demandes?.besoin}</span>
          <a href={lienWhatsApp(pl.demandes?.client_telephone, 'Bonjour, ici l\'équipe Yawilink au sujet de votre signalement.')} target="_blank" rel="noreferrer">Contacter le client</a>
          {!pl.traitee && (
            <div className="grille2" style={{ gap: 8 }}>
              {pl.demandes?.prestataires?.statut === 'valide'
                ? <button className="btn btn-rouge btn-petit" onClick={() => suspendre(pl.demandes.prestataires.id)}>Suspendre</button>
                : <span className="petit" style={{ alignSelf: 'center' }}>Prestataire {pl.demandes?.prestataires?.statut}</span>}
              <button className="btn btn-blanc btn-petit" onClick={() => traiter(pl)}>Marquer traitée</button>
            </div>
          )}
        </div>
      ))}
    </>
  );
}
