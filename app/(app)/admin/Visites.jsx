'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// Noms simples des pages du site et de l'application
const NOMS = [
  [/^\/$/, 'Accueil du site'],
  [/^\/prestataires/, 'Liste des prestataires'],
  [/^\/p\//, "Profil d'un prestataire"],
  [/^\/service\//, "Page d'un service"],
  [/^\/app/, "Accueil de l'application"],
  [/^\/connexion/, 'Connexion / inscription'],
  [/^\/mes-demandes/, 'Mes demandes (client)'],
  [/^\/pro\/inscription/, 'Inscription prestataire'],
  [/^\/pro/, 'Espace prestataire'],
  [/^\/devenir-prestataire/, 'Devenir prestataire'],
  [/^\/services/, 'Services'],
  [/^\/comment-ca-marche/, 'Comment ça marche'],
  [/^\/a-propos/, 'À propos'],
  [/^\/contact/, 'Contact'],
  [/^\/(conditions|confidentialite|mentions-legales|charte|informations-legales)/, 'Textes légaux'],
];
const nomPage = (p) => NOMS.find(([r]) => r.test(p))?.[1] || p;
const APPAREILS = { telephone: 'Téléphone', tablette: 'Tablette', ordinateur: 'Ordinateur', inconnu: 'Inconnu' };

export default function Visites() {
  const [jours, setJours] = useState(30);
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    setD(null); setErreur('');
    supabase.rpc('statistiques_visites', { p_jours: jours }).then(({ data, error }) => {
      if (error) { setErreur('Les visites seront comptées dès la mise à jour de la base (SQL 0012).'); return; }
      setD(data);
    });
    supabase.rpc('nettoyer_visites').then(() => {}, () => {});
  }, [jours]);

  const max = d ? Math.max(1, ...d.jours.map((j) => j.vues)) : 1;
  const total = (l) => l.reduce((s, x) => s + x.vues, 0) || 1;

  return (
    <>
      <div className="entete">
        <h2 className="ck-h2" style={{ fontSize: 19 }}>Visites du site</h2>
        <div className="puces" style={{ flexWrap: 'nowrap' }}>
          {[7, 30, 90].map((n) => <button key={n} className={`puce ${jours === n ? 'on' : ''}`} onClick={() => setJours(n)}>{n} j</button>)}
        </div>
      </div>
      {erreur && <div className="alerte-demo">{erreur}</div>}
      {!d && !erreur && <p className="vide">Chargement…</p>}
      {d && (
        <>
          <div className="ck-chiffres">
            <div><b>{d.aujourdhui.visiteurs}</b><span>Visiteurs aujourd'hui</span></div>
            <div><b>{d.aujourdhui.vues}</b><span>Pages vues aujourd'hui</span></div>
            <div><b>{d.periode.visiteurs}</b><span>Visiteurs sur {jours} jours</span></div>
            <div><b>{d.periode.vues}</b><span>Pages vues sur {jours} jours</span></div>
          </div>

          <section className="carte">
            <h2 className="ck-h2">Pages vues par jour</h2>
            <div className="ck-barres" role="img" aria-label={`Pages vues par jour : ${d.jours.map((j) => j.vues).join(', ')}`}>
              {d.jours.map((j) => {
                const date = new Date(j.jour);
                return (
                  <span key={j.jour} title={`${date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} : ${j.vues} pages vues, ${j.visiteurs} visiteurs`}>
                    <i style={{ height: `${Math.max(3, (j.vues / max) * 100)}%` }} />
                    <small>{jours <= 30 || date.getDate() % 5 === 0 ? date.getDate() : ''}</small>
                  </span>
                );
              })}
            </div>
          </section>

          <div className="ck-deux">
            <section className="carte">
              <h2 className="ck-h2">Pages les plus vues</h2>
              {d.pages.length === 0 && <p className="petit">Aucune visite pour le moment.</p>}
              {d.pages.map((p) => (
                <div key={p.page} className="barre-stat">
                  <span title={p.page}>{nomPage(p.page)}</span><b>{p.vues}</b>
                  <i style={{ width: `${(p.vues / d.pages[0].vues) * 100}%` }} />
                </div>
              ))}
            </section>
            <section className="carte">
              <h2 className="ck-h2">D'où viennent les visiteurs</h2>
              {d.origines.map((o) => (
                <div key={o.origine} className="barre-stat">
                  <span>{o.origine}</span><b>{Math.round((o.vues / total(d.origines)) * 100)} %</b>
                  <i style={{ width: `${(o.vues / total(d.origines)) * 100}%` }} />
                </div>
              ))}
              <h2 className="ck-h2" style={{ marginTop: 14 }}>Appareils</h2>
              {d.appareils.map((a) => (
                <div key={a.appareil} className="barre-stat">
                  <span>{APPAREILS[a.appareil] || a.appareil}</span><b>{Math.round((a.vues / total(d.appareils)) * 100)} %</b>
                  <i style={{ width: `${(a.vues / total(d.appareils)) * 100}%` }} />
                </div>
              ))}
            </section>
          </div>
          <p className="petit">Les visites sont comptées par Yawilink, sans outil extérieur. Les pages de l'administration ne sont pas comptées.</p>
        </>
      )}
    </>
  );
}
