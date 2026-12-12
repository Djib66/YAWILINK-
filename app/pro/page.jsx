'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, lienWhatsApp, masquerNumero } from '@/lib/supabase';

const LIBELLES = { nouvelle: 'Nouvelle', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };
const STATUTS = {
  en_attente: 'Votre dossier est en cours de vérification. Votre profil sera visible dès sa validation.',
  refuse: 'Votre dossier a été refusé.',
  suspendu: 'Votre profil est suspendu. Contactez l\'équipe Yawilink.',
};

export default function EspacePro() {
  const router = useRouter();
  const [p, setP] = useState(null);
  const [demandes, setDemandes] = useState([]);

  async function charger(uid) {
    const { data: presta } = await supabase.from('prestataires')
      .select('id, nom, statut, motif_refus, note_moyenne, nb_avis').eq('user_id', uid).maybeSingle();
    if (!presta) { router.replace('/pro/inscription'); return; }
    setP(presta);
    const { data } = await supabase.from('demandes')
      .select('id, client_telephone, besoin, statut, created_at, communes(nom), avis(note)')
      .eq('prestataire_id', presta.id).order('created_at', { ascending: false }).limit(100);
    setDemandes(data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/pro/connexion');
      else charger(data.session.user.id);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function repondre(d) {
    if (d.statut === 'nouvelle') {
      await supabase.from('demandes').update({ statut: 'en_cours' }).eq('id', d.id);
      setDemandes((ds) => ds.map((x) => (x.id === d.id ? { ...x, statut: 'en_cours' } : x)));
    }
    window.open(lienWhatsApp(d.client_telephone, `Bonjour, ici ${p.nom} (Yawilink). Je fais suite à votre demande : « ${d.besoin} ».`), '_blank');
  }

  async function terminer(d) {
    const { data: token, error } = await supabase.rpc('terminer_demande', { p_demande_id: d.id });
    if (error) { alert(error.message); return; }
    setDemandes((ds) => ds.map((x) => (x.id === d.id ? { ...x, statut: 'terminee' } : x)));
    const lien = `${window.location.origin}/avis/${token}`;
    window.open(lienWhatsApp(d.client_telephone, `Merci d'avoir fait appel à ${p.nom} via Yawilink. Donnez votre avis ici : ${lien}`), '_blank');
  }

  async function deconnexion() {
    await supabase.auth.signOut();
    router.replace('/pro/connexion');
  }

  if (!p) return <p className="vide">Chargement…</p>;
  const nb = (s) => demandes.filter((d) => d.statut === s).length;

  return (
    <>
      <div className="entete">
        <span className="logo">Yawilink <span>· Espace pro</span></span>
        {p.statut === 'valide' && <span className="badge">✔ Vérifié</span>}
      </div>
      {p.statut !== 'valide' && (
        <div className={p.statut === 'en_attente' ? 'info' : 'erreur'}>
          {STATUTS[p.statut]}{p.statut === 'refuse' && p.motif_refus ? ` Motif : ${p.motif_refus}` : ''}
        </div>
      )}
      <h1 style={{ fontSize: 24 }}>Mes demandes</h1>
      <div className="grille3">
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb('nouvelle')}</b><span className="petit" style={{ fontSize: 12 }}>Nouvelles</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb('en_cours')}</b><span className="petit" style={{ fontSize: 12 }}>En cours</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{p.nb_avis ? `★ ${p.note_moyenne}` : '—'}</b><span className="petit" style={{ fontSize: 12 }}>Ma note</span></div>
      </div>
      {demandes.length === 0 && <p className="vide">Aucune demande pour le moment.</p>}
      {demandes.map((d) => (
        <div key={d.id} className="carte">
          <div className="entete">
            <span className={`etat etat-${d.statut}`}>{LIBELLES[d.statut]}</span>
            <span className="petit" style={{ fontSize: 12 }}>{d.communes?.nom ? `${d.communes.nom} · ` : ''}{new Date(d.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
          </div>
          <p style={{ fontSize: 15 }}>{d.besoin}</p>
          <span className="petit">{masquerNumero(d.client_telephone)}</span>
          {(d.statut === 'nouvelle' || d.statut === 'en_cours') && (
            <button className="btn btn-vert btn-petit" onClick={() => repondre(d)}>Répondre sur WhatsApp</button>
          )}
          {d.statut === 'en_cours' && (
            <>
              <button className="btn btn-blanc btn-petit" style={{ borderColor: 'var(--vert)', color: 'var(--vert)' }} onClick={() => terminer(d)}>Marquer comme terminée</button>
              <p className="petit" style={{ fontSize: 12 }}>Le client recevra un lien WhatsApp pour laisser un avis.</p>
            </>
          )}
          {d.statut === 'terminee' && <span className="petit">{d.avis?.note ? `Avis reçu : ${'★'.repeat(d.avis.note)}` : 'En attente de l\'avis du client'}</span>}
        </div>
      ))}
      <button className="btn btn-blanc btn-petit" onClick={deconnexion}>Se déconnecter</button>
    </>
  );
}
