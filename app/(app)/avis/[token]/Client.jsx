'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Retour from '@/components/Retour';
import { Star } from 'lucide-react';

export default function Avis() {
  const token = useParametre('token');
  const [infos, setInfos] = useState(undefined);
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState('');
  const [probleme, setProbleme] = useState('');
  const [mode, setMode] = useState('avis'); // avis | probleme | merci
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    supabase.rpc('lire_demande_avis', { p_token: token }).then(({ data }) => setInfos(data?.[0] || null));
  }, [token]);

  async function envoyerAvis() {
    setErreur('');
    if (!note) { setErreur('Choisissez une note.'); return; }
    const { error } = await supabase.rpc('laisser_avis', { p_token: token, p_note: note, p_commentaire: commentaire });
    if (error) setErreur(error.message); else setMode('merci');
  }

  async function envoyerProbleme() {
    setErreur('');
    if (probleme.trim().length < 3) { setErreur('Décrivez le problème.'); return; }
    const { error } = await supabase.rpc('signaler_probleme', { p_token: token, p_message: probleme.trim() });
    if (error) setErreur(error.message); else setMode('merci');
  }

  const entete = null;
  if (infos === undefined) return <p className="vide">Chargement…</p>;
  if (infos === null) return <>{entete}<p className="vide">Ce lien n'est pas valide.</p></>;
  if (mode === 'merci') return <>{entete}<h1>Merci !</h1><p className="sous">Votre retour a bien été envoyé.</p></>;

  return (
    <>
      <Retour secours="/app" />
      {entete}
      <div className="pile" style={{ gap: 8 }}>
        <h1>Comment s'est passée l'intervention ?</h1>
        <p className="sous">{infos.prestataire_nom}{infos.terminee ? ' a marqué votre demande comme terminée.' : ''}</p>
      </div>
      {mode === 'avis' && (infos.deja_note ? (
        <div className="info">Vous avez déjà laissé un avis. Merci !</div>
      ) : !infos.terminee ? (
        <div className="info">Vous pourrez noter le prestataire dès qu'il aura marqué l'intervention comme terminée.</div>
      ) : (
        <div className="carte" style={{ gap: 18, padding: 18 }}>
          <div className="pile">
            <label>Votre note</label>
            <div className="etoiles">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} className={`etoile ${n <= note ? 'on' : ''}`} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} onClick={() => setNote(n)}><Star /></button>
              ))}
            </div>
          </div>
          <div className="champ">
            <label htmlFor="com">Un commentaire (facultatif)</label>
            <textarea id="com" rows={4} placeholder="Ponctualité, qualité du travail, prix respecté…" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
          </div>
          {erreur && <div className="erreur">{erreur}</div>}
          <button className="btn btn-vert" onClick={envoyerAvis}>Envoyer mon avis</button>
        </div>
      ))}
      {mode === 'avis' && (
        <div className="pile">
          <label>Un problème avec l'intervention ?</label>
          <button className="btn btn-rouge" onClick={() => { setErreur(''); setMode('probleme'); }}>Signaler un problème</button>
        </div>
      )}
      {mode === 'probleme' && (
        <div className="carte" style={{ gap: 14 }}>
          <div className="champ">
            <label htmlFor="pb">Expliquez ce qui s'est passé</label>
            <textarea id="pb" rows={5} value={probleme} onChange={(e) => setProbleme(e.target.value)} />
          </div>
          {erreur && <div className="erreur">{erreur}</div>}
          <button className="btn btn-rouge" onClick={envoyerProbleme}>Envoyer le signalement</button>
          <button className="btn btn-blanc" onClick={() => setMode('avis')}>Annuler</button>
        </div>
      )}
      <p className="petit" style={{ textAlign: 'center', fontSize: 12 }}>Ce lien est personnel et ne sert qu'une fois pour l'avis.</p>
    </>
  );
}
