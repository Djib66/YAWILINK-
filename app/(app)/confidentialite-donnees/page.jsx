'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Retour from '@/components/Retour';
import ActiverNotifications from '@/components/ActiverNotifications';
import { T, useT } from '@/lib/affichage';
import { Download, FileText, Trash2 } from 'lucide-react';

const REGLAGES = [
  { cle: 'afficher_en_ligne', titre: 'Afficher « en ligne »', aide: 'Les autres membres voient quand vous êtes actif sur Yawilink.' },
  { cle: 'partager_position', titre: 'Partager ma position pendant une mission', aide: 'Seulement avec la personne concernée, et seulement jusqu\'au début du service.' },
  { cle: 'notif_nouveautes', titre: 'Recevoir les nouveautés Yawilink', aide: 'Les messages, devis et étapes de vos missions restent toujours notifiés.' },
];

// Réglages de confidentialité du membre connecté : ce qu'il partage, ses données, la suppression du compte
export default function ConfidentialiteDonnees() {
  const t = useT();
  const router = useRouter();
  const [moi, setMoi] = useState(undefined);
  const [profil, setProfil] = useState(null);
  const [indispo, setIndispo] = useState(false); // la base n'a pas encore la mise à jour 0011
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [suppression, setSuppression] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user;
      if (!u || u.is_anonymous) { router.replace('/connexion'); return; }
      setMoi(u);
      const { data: p, error } = await supabase.from('profils').select('user_id, afficher_en_ligne, partager_position, notif_nouveautes').eq('user_id', u.id).maybeSingle();
      if (error) { setIndispo(true); return; }
      setProfil(p || { user_id: u.id, afficher_en_ligne: true, partager_position: true, notif_nouveautes: false, absent: true });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function changer(cle, valeur) {
    setErreur(''); setMessage('');
    const avant = profil;
    setProfil({ ...profil, [cle]: valeur });
    const { error } = profil.absent
      ? { error: { message: 'Complétez d\'abord votre profil.' } }
      : await supabase.from('profils').update({ [cle]: valeur }).eq('user_id', moi.id);
    if (error) { setProfil(avant); setErreur(error.message); return; }
    setMessage('Réglage enregistré.');
  }

  async function telecharger() {
    setErreur(''); setMessage('');
    const { data, error } = await supabase.rpc('mes_donnees');
    if (error) { setErreur('Le téléchargement sera disponible après la mise à jour de la base.'); return; }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `yawilink-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage('Fichier téléchargé.');
  }

  async function supprimer() {
    setErreur('');
    const { error } = await supabase.rpc('supprimer_mon_compte', { p_motif: null });
    if (error) { setErreur(error.message); return; }
    await supabase.auth.signOut();
    router.replace('/');
  }

  if (moi === undefined) return <p className="vide"><T>Chargement…</T></p>;

  return (
    <>
      <div className="entete-page">
        <Retour secours="/app" />
        <div className="pile" style={{ gap: 2 }}>
          <h1><T>Confidentialité et données</T></h1>
          <span className="sous"><T>Choisissez ce que vous partagez. Vos données ne sont jamais vendues.</T></span>
        </div>
      </div>

      {indispo && <div className="alerte-demo"><T>Ces réglages seront disponibles après la mise à jour de la base.</T></div>}
      {message && <div className="info"><T>{message}</T></div>}
      {erreur && <div className="erreur"><T>{erreur}</T></div>}

      {profil && (
        <section className="carte" style={{ gap: 4 }}>
          <h2><T>Ce que les autres voient</T></h2>
          {REGLAGES.map((r) => (
            <label key={r.cle} className="interrupteur reglage">
              <span className="pile" style={{ gap: 2 }}>
                <b style={{ fontWeight: 600 }}><T>{r.titre}</T></b>
                <span className="petit"><T>{r.aide}</T></span>
              </span>
              <input type="checkbox" checked={Boolean(profil[r.cle])} onChange={(e) => changer(r.cle, e.target.checked)} />
            </label>
          ))}
          <ActiverNotifications mode="reglage" />
        </section>
      )}

      <section className="carte" style={{ gap: 8 }}>
        <h2><T>Mes données</T></h2>
        <p className="petit"><T>Vous pouvez obtenir une copie de tout ce que Yawilink garde sur vous : compte, profil, demandes, messages et notifications.</T></p>
        <button className="btn btn-blanc btn-petit" onClick={telecharger}><Download size={18} /> <T>Télécharger mes données</T></button>
        <Link className="btn btn-blanc btn-petit" href="/informations-legales"><FileText size={18} /> <T>Informations légales</T></Link>
      </section>

      <section className="carte" style={{ gap: 8 }}>
        <h2><T>Supprimer mon compte</T></h2>
        <p className="petit"><T>Votre compte, votre profil et vos notifications sont supprimés. Les factures déjà émises sont conservées sans votre nom, comme la loi l'exige. Pour un prestataire, le profil est masqué immédiatement et l'équipe termine la suppression.</T></p>
        {!suppression ? (
          <button className="btn btn-rouge btn-petit" onClick={() => setSuppression(true)}><Trash2 size={18} /> <T>Supprimer mon compte</T></button>
        ) : (
          <div className="pile" style={{ gap: 8 }}>
            <label className="petit" htmlFor="confirmer-suppression">{t('Pour confirmer, écrivez {mot} ci-dessous.', { mot: 'SUPPRIMER' })}</label>
            <input id="confirmer-suppression" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="off" />
            <div className="grille2" style={{ gap: 8 }}>
              <button className="btn btn-blanc btn-petit" onClick={() => { setSuppression(false); setConfirmation(''); }}><T>Annuler</T></button>
              <button className="btn btn-rouge btn-petit" disabled={confirmation.trim().toUpperCase() !== 'SUPPRIMER'} onClick={supprimer}><T>Supprimer définitivement</T></button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
