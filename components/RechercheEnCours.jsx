'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { lienAppel } from '@/lib/config';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

// Demande envoyée, personne n'a encore accepté : on montre la recherche en cours (comme un VTC)
export default function RechercheEnCours({ demande, metierNom, onChange }) {
  const t = useT();
  const [etat, setEtat] = useState(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    let fini = false;
    const lire = async () => {
      const { data, error } = await supabase.rpc('etat_diffusion', { p_id: demande.id });
      if (!fini) setEtat(error ? { indispo: true } : data);
    };
    lire();
    const minuterie = setInterval(lire, 8000);
    return () => { fini = true; clearInterval(minuterie); };
  }, [demande.id]);

  async function annuler() {
    if (!confirm(t('Annuler votre demande ?'))) return;
    setEnvoi(true); setErreur('');
    const { error } = await supabase.rpc('annuler_ma_demande', { p_id: demande.id });
    setEnvoi(false);
    if (error) setErreur(error.message); else onChange?.();
  }

  const nom = (metierNom || t('prestataire')).toLowerCase();
  const prevenus = etat?.prevenus || 0;
  const personne = etat && !etat.indispo && prevenus === 0;

  return (
    <section className="carte recherche-vtc">
      <div className={`radar ${personne ? 'calme' : ''}`} aria-hidden>
        <span /><span /><span />
        <i><IconeMetier slug={demande.metier_slug} nu taille={30} /></i>
      </div>
      {!personne ? (
        <>
          <h2>{t('On prévient les {metier}s proches', { metier: nom })}</h2>
          {etat && !etat.indispo && (
            <p className="sous">
              {t(prevenus > 1 ? '{n} prévenus' : '{n} prévenu', { n: prevenus })}
              {etat.vus > 0 && ` · ${t(etat.vus > 1 ? '{n} ont vu votre demande' : '{n} a vu votre demande', { n: etat.vus })}`}
            </p>
          )}
          <p className="petit"><T>Dès qu'un prestataire accepte, vous le voyez ici avec sa position et son heure d'arrivée.</T></p>
        </>
      ) : (
        <>
          <h2><T>Aucun prestataire disponible pour l'instant</T></h2>
          <p className="sous"><T>L'équipe Yawilink a reçu votre demande et cherche pour vous. Vous serez prévenu ici.</T></p>
          <a className="btn btn-blanc" href={lienAppel()}><T>Appeler Yawilink</T></a>
        </>
      )}
      {erreur && <div className="erreur"><T>{erreur}</T></div>}
      <button className="lien-btn" disabled={envoi} onClick={annuler}><T>Annuler ma demande</T></button>
    </section>
  );
}
