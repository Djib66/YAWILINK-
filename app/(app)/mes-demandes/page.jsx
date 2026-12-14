'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { gnf, SUIVI_CLIENT, rangEtape } from '@/lib/mission';

// Espace client : toutes les demandes faites depuis ce téléphone
export default function MesDemandes() {
  const [liste, setListe] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setListe([]); return; }
      const { data: r } = await supabase.from('requetes')
        .select('id, metier_slug, description, etape, statut, montant_total, facture_numero, created_at')
        .eq('client_user_id', data.session.user.id).order('created_at', { ascending: false });
      setListe(r || []);
    });
  }, []);

  if (liste === null) return <p className="vide">Chargement…</p>;

  return (
    <>
      <h1 style={{ fontSize: 24 }}>Mes demandes</h1>
      {liste.length === 0 && (
        <div className="pile" style={{ gap: 14 }}>
          <p className="vide">Aucune demande sur ce téléphone pour le moment.</p>
          <Link href="/" className="btn btn-vert">Faire une demande</Link>
        </div>
      )}
      {liste.map((r) => {
        const m = trouverMetier(r.metier_slug);
        const etat = r.statut === 'annulee' ? 'Annulée'
          : [...SUIVI_CLIENT].reverse().find((s) => rangEtape(s.etapes[0]) <= rangEtape(r.etape))?.nom;
        return (
          <Link key={r.id} href={`/mes-demandes/${r.id}`} className={`carte carte-lien ${r.etape === 'devis_envoye' ? 'carte-alerte' : ''}`} style={{ gap: 6 }}>
            <div className="entete">
              <b>{m?.icone} {m?.nom}</b>
              <span className="petit" style={{ fontSize: 12 }}>{new Date(r.created_at).toLocaleDateString('fr-FR')}</span>
            </div>
            <span style={{ fontSize: 14 }}>{r.description}</span>
            <span className="action-suivante">{r.etape === 'devis_envoye' ? `Devis à accepter · ${gnf(r.montant_total)} →` : `${etat} →`}</span>
          </Link>
        );
      })}
      <p className="petit" style={{ textAlign: 'center' }}>Vos demandes sont gardées sur ce téléphone, sans mot de passe.</p>
    </>
  );
}
