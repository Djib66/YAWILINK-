'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { gnf, SUIVI, rangEtape, etapeVue } from '@/lib/mission';
import Retour from '@/components/Retour';
import ActiverNotifications from '@/components/ActiverNotifications';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

// Espace client : toutes les demandes faites depuis ce téléphone
export default function MesDemandes() {
  const t = useT();
  const [liste, setListe] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setListe([]); return; }
      const { data: r } = await supabase.from('requetes')
        .select('id, metier_slug, description, etape, statut, montant_total, facture_numero, created_at, arrivee_le, arrivee_confirmee_le')
        .eq('client_user_id', data.session.user.id).order('created_at', { ascending: false });
      setListe(r || []);
    });
  }, []);

  if (liste === null) return <p className="vide"><T>Chargement…</T></p>;

  return (
    <>
      <div className="entete-page"><Retour href="/app" /><h1><T>Mes demandes</T></h1></div>
      {liste.length > 0 && <ActiverNotifications />}
      {liste.length === 0 && (
        <div className="pile" style={{ gap: 14 }}>
          <p className="vide"><T>Aucune demande pour le moment.</T></p>
          <Link href="/app" className="btn btn-vert"><T>Faire une demande</T></Link>
        </div>
      )}
      {liste.map((r) => {
        const m = trouverMetier(r.metier_slug);
        const etat = r.statut === 'annulee' ? 'Annulée'
          : [...SUIVI].reverse().find((s) => rangEtape(s.etapes[0]) <= rangEtape(etapeVue(r.etape, 'client')))?.client;
        const aConfirmer = r.arrivee_le && !r.arrivee_confirmee_le && r.etape === 'arrive';
        return (
          <Link key={r.id} href={`/mes-demandes/${r.id}`} className={`carte carte-lien ${r.etape === 'devis_envoye' || aConfirmer ? 'carte-alerte' : ''}`} style={{ gap: 6 }}>
            <div className="entete">
              <b style={{ display: 'flex', alignItems: 'center', gap: 10 }}><IconeMetier slug={r.metier_slug} taille={32} /> <T>{m?.nom}</T></b>
              <span className="petit" style={{ fontSize: 12 }}>{new Date(r.created_at).toLocaleDateString('fr-FR')}</span>
            </div>
            <span style={{ fontSize: 14 }}>{r.description}</span>
            <span className="action-suivante">{r.etape === 'devis_envoye' ? `${t('Devis à accepter')} · ${gnf(r.montant_total)} ` : aConfirmer ? t('Le prestataire est-il arrivé ? Confirmez') + ' ' : `${t(etat)} `}</span>
          </Link>
        );
      })}
      <p className="petit" style={{ textAlign: 'center' }}><T>Toutes vos demandes sont gardées dans votre compte.</T></p>
    </>
  );
}
