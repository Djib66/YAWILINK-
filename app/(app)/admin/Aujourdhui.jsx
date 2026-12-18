'use client';
import { useEffect, useState } from 'react';
import { supabase, initiales } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { presence } from '@/lib/marketplace';
import ActiverNotifications from '@/components/ActiverNotifications';
import Carte, { Legende } from '@/components/Carte';
import { ChevronRight, Inbox, Search } from 'lucide-react';

const MIN = 60 * 1000;
const RETARD_MIN = 60; // mission acceptée depuis plus d'une heure sans arrivée

export function depuis(date) {
  const m = Math.round((Date.now() - new Date(date).getTime()) / MIN);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} jours`;
}

// Onglet « Aujourd'hui » : l'état, la recherche, 4 chiffres, ce qu'il faut faire tout de suite, la carte
export default function Aujourdhui({ aller, ouvrirPresta }) {
  const [d, setD] = useState(null);
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);

  async function charger() {
    const auj = new Date(); auj.setHours(0, 0, 0, 0);
    const [pr, nouv, devis, retards, pl, jour, enCours, derniere] = await Promise.all([
      supabase.from('prestataires').select('id, nom, statut, derniere_activite, disponible, demo, latitude, longitude, photo_url, created_at, metiers(nom)'),
      supabase.from('requetes').select('id, description, metier_slug, client_nom, created_at')
        .eq('statut', 'nouvelle').is('prestataire_id', null).order('created_at').limit(5),
      supabase.from('requetes').select('id, metier_slug, montant_total, prestataires(nom)').eq('etape', 'devis_a_valider').limit(5),
      supabase.from('requetes').select('id', { count: 'exact', head: true })
        .in('etape', ['acceptee', 'en_route']).is('arrivee_le', null).neq('statut', 'annulee')
        .lt('accepte_le', new Date(Date.now() - RETARD_MIN * MIN).toISOString()),
      supabase.from('plaintes').select('id, message, created_at').eq('traitee', false).order('created_at').limit(5),
      supabase.from('requetes').select('id', { count: 'exact', head: true }).gte('created_at', auj.toISOString()),
      supabase.from('requetes').select('id', { count: 'exact', head: true })
        .in('etape', ['acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_accepte', 'travaux'])
        .neq('statut', 'annulee'),
      supabase.from('requetes').select('created_at').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    const ps = pr.data || [];
    const valides = ps.filter((p) => p.statut === 'valide');
    setD({
      aVerifier: ps.filter((p) => p.statut === 'en_attente').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
      nouvelles: nouv.data || [],
      devis: devis.data || [],
      retards: retards.count || 0,
      plaintes: pl.data || [],
      aujourdhui: jour.count || 0,
      enCours: enCours.count || 0,
      enLigne: valides.filter((p) => !p.demo && p.disponible !== false && presence(p.derniere_activite).enLigne),
      valides,
      derniere: derniere.data?.created_at || null,
    });
  }

  useEffect(() => {
    charger();
    const t = setInterval(charger, 60000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Recherche dans les prestataires et les demandes clients
  useEffect(() => {
    const mot = q.trim();
    if (mot.length < 2) { setRes(null); return undefined; }
    const t = setTimeout(async () => {
      const m = mot.replace(/[%,()]/g, ' ');
      const [p, r] = await Promise.all([
        supabase.from('prestataires').select('id, nom, statut, photo_url, metiers(nom)')
          .or(`nom.ilike.%${m}%,whatsapp.ilike.%${m}%`).limit(8),
        supabase.from('requetes').select('id, description, client_nom, client_telephone, metier_slug, created_at')
          .or(`description.ilike.%${m}%,client_telephone.ilike.%${m}%,client_nom.ilike.%${m}%`)
          .order('created_at', { ascending: false }).limit(8),
      ]);
      setRes({ p: p.data || [], r: r.data || [] });
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  async function supprimerExemples() {
    if (!confirm('Supprimer tous les profils exemples ? Les vrais prestataires ne sont pas touchés.')) return;
    const { error } = await supabase.from('prestataires').delete().eq('demo', true);
    if (error) { alert(error.message); return; }
    charger();
  }

  const calme = d?.derniere && Date.now() - new Date(d.derniere).getTime() > 24 * 3600 * 1000;
  const metier = (slug) => trouverMetier(slug)?.nom || slug;

  // Une ligne = une chose précise à faire, avec son bouton
  const lignes = !d ? [] : [
    ...d.plaintes.map((p) => ({ cle: `pl${p.id}`, ton: 'rouge', titre: 'Réclamation', detail: `${p.message.slice(0, 70)} · ${depuis(p.created_at)}`, action: 'Traiter', go: () => aller('demandes', 'plaintes') })),
    ...(d.retards ? [{ cle: 'ret', ton: 'rouge', titre: `${d.retards} mission(s) en retard`, detail: "Acceptée(s) depuis plus d'une heure, prestataire pas encore arrivé", action: 'Voir', go: () => aller('demandes', 'en_cours') }] : []),
    ...d.nouvelles.map((r) => ({ cle: `r${r.id}`, ton: 'rouge', titre: `${metier(r.metier_slug)} · ${r.client_nom || 'Client'}`, detail: `Personne n'a encore accepté · ${depuis(r.created_at)}`, action: 'Attribuer', plein: true, go: () => aller('demandes', 'a_traiter') })),
    ...d.devis.map((r) => ({ cle: `dv${r.id}`, ton: 'jaune', titre: `Devis${r.montant_total ? ` ${Number(r.montant_total).toLocaleString('fr-FR')} GNF` : ''}`, detail: `${r.prestataires?.nom || ''} · ${metier(r.metier_slug)} · à valider`, action: 'Valider', go: () => aller('demandes', 'en_cours') })),
    ...d.aVerifier.slice(0, 5).map((p) => ({ cle: `p${p.id}`, ton: 'jaune', titre: p.nom, detail: `${p.metiers?.nom || 'Prestataire'} · dossier à vérifier · ${depuis(p.created_at)}`, action: 'Vérifier', go: () => ouvrirPresta(p.id) })),
  ];
  const exemples = d ? d.valides.filter((p) => p.demo).length : 0;
  const surCarte = d ? d.valides.filter((p) => p.latitude != null) : [];

  return (
    <div className="ck">
      <ActiverNotifications />
      <div className="ck-tete">
        <h1>Aujourd'hui</h1>
        {d && (
          <span className={`ck-etat ${calme ? 'attention' : ''}`}>
            <i />
            {!d.derniere ? 'Aucune demande pour le moment' : calme ? `Aucune demande ${depuis(d.derniere)}` : `Tout va bien · dernière demande ${depuis(d.derniere)}`}
          </span>
        )}
      </div>

      <label className="ck-recherche">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un prestataire, un client, un numéro…" aria-label="Chercher" />
      </label>
      {res && (
        <div className="carte ck-resultats">
          {res.p.length === 0 && res.r.length === 0 && <span className="petit">Aucun résultat pour « {q} ».</span>}
          {res.p.map((p) => (
            <button key={p.id} className="ck-res" onClick={() => ouvrirPresta(p.id)}>
              {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" /> : <span className="avatar">{initiales(p.nom)}</span>}
              <span><b>{p.nom}</b><small>Prestataire · {p.metiers?.nom} · {p.statut.replace('_', ' ')}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
          {res.r.map((r) => (
            <button key={r.id} className="ck-res" onClick={() => aller('demandes', 'toutes')}>
              <span className="avatar"><Inbox size={18} /></span>
              <span><b>{r.client_nom || 'Client'} · {metier(r.metier_slug)}</b><small>{r.description.slice(0, 90)} · {depuis(r.created_at)}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}

      {!d ? <p className="vide">Chargement…</p> : (
        <>
          <div className="ck-chiffres">
            <button onClick={() => aller('demandes', 'toutes')}><b>{d.aujourdhui}</b><span>Demandes aujourd'hui</span></button>
            <button onClick={() => aller('demandes', 'en_cours')}><b>{d.enCours}</b><span>Missions en cours</span></button>
            <button onClick={() => aller('prestataires', 'valide')}><b>{d.enLigne.length}</b><span>Prestataires en ligne</span></button>
            <button onClick={() => aller('prestataires', 'en_attente')}><b>{d.aVerifier.length}</b><span>Dossiers à vérifier</span></button>
          </div>

          <section className="ck-bloc">
            <h2 className="ck-h2">À traiter maintenant</h2>
            <div className="ck-liste">
              {lignes.length === 0 && <p className="petit" style={{ padding: 10 }}>Rien d'urgent. Tout est à jour.</p>}
              {lignes.map((l) => (
                <div key={l.cle} className="ck-at">
                  <span className={`ck-pastille ${l.ton}`} />
                  <span className="ck-at-txt"><b>{l.titre}</b><small>{l.detail}</small></span>
                  <button className={`ck-act ${l.plein ? 'plein' : ''}`} onClick={l.go}>{l.action}</button>
                </div>
              ))}
            </div>
          </section>

          <section className="ck-bloc">
            <div className="entete">
              <h2 className="ck-h2">Prestataires sur la carte · {surCarte.length}</h2>
              <button className="ck-lien" onClick={() => aller('demandes', 'en_cours')}>Suivi des missions</button>
            </div>
            <Carte hauteur={300} outils regrouper points={surCarte.map((a) => ({
              id: a.id, lat: a.latitude, lng: a.longitude, type: 'presta', photo: a.photo_url, etiquette: a.nom,
              titre: `${a.nom} · ${a.metiers?.nom || ''}${a.demo ? ' (exemple)' : ''}`, lien: `/p/${a.id}`,
            }))} />
            <Legende elements={[['presta', 'Prestataire validé']]} />
            {exemples > 0 && (
              <div className="alerte-demo" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {exemples} profil(s) exemple(s) sont affichés aux clients. Supprimez-les quand vous aurez assez de vrais prestataires.
                <button className="btn btn-blanc btn-petit" onClick={supprimerExemples}>Supprimer les profils exemples</button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
