'use client';
import { useEffect, useState } from 'react';
import { supabase, initiales } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { presence } from '@/lib/marketplace';
import ActiverNotifications from '@/components/ActiverNotifications';
import {
  Archive, BarChart3, BadgeCheck, ChevronRight, ClockAlert, HardHat, IdCard, Inbox, Map, Radio, ReceiptText, Search, ShieldAlert, Users,
} from 'lucide-react';

const MIN = 60 * 1000;
const RETARD_MIN = 60; // mission acceptée depuis plus d'une heure sans arrivée

function depuis(date) {
  const m = Math.round((Date.now() - new Date(date).getTime()) / MIN);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} jours`;
}

// Accueil de l'administration : l'état, la recherche, « À faire maintenant », les chiffres du jour
export default function Cockpit({ aller, ouvrirPresta }) {
  const [d, setD] = useState(null);
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);

  useEffect(() => {
    (async () => {
      const il14j = new Date(Date.now() - 14 * 24 * 3600 * 1000);
      il14j.setHours(0, 0, 0, 0);
      const [pr, rq, retards, pl, derniere] = await Promise.all([
        supabase.from('prestataires').select('id, statut, derniere_activite, disponible, note_moyenne, demo'),
        supabase.from('requetes').select('id, statut, etape, created_at').gte('created_at', il14j.toISOString()).limit(5000),
        supabase.from('requetes').select('id', { count: 'exact', head: true })
          .in('etape', ['acceptee', 'en_route']).is('arrivee_le', null).neq('statut', 'annulee')
          .lt('accepte_le', new Date(Date.now() - RETARD_MIN * MIN).toISOString()),
        supabase.from('plaintes').select('id', { count: 'exact', head: true }).eq('traitee', false),
        supabase.from('requetes').select('created_at').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      const ps = pr.data || [];
      const rs = rq.data || [];
      const auj = new Date(); auj.setHours(0, 0, 0, 0);
      const jours = Array.from({ length: 14 }, (_, i) => {
        const j = new Date(il14j); j.setDate(j.getDate() + i);
        return { j, n: 0 };
      });
      rs.forEach((r) => {
        const t = new Date(r.created_at); t.setHours(0, 0, 0, 0);
        const i = Math.round((t - il14j) / (24 * 3600 * 1000));
        if (jours[i]) jours[i].n += 1;
      });
      const valides = ps.filter((p) => p.statut === 'valide' && !p.demo);
      const notes = valides.map((p) => Number(p.note_moyenne)).filter((n) => n > 0);
      setD({
        aVerifier: ps.filter((p) => p.statut === 'en_attente').length,
        nouvelles: rs.filter((r) => r.statut === 'nouvelle').length,
        devis: rs.filter((r) => r.etape === 'devis_a_valider').length,
        retards: retards.count || 0,
        plaintes: pl.count || 0,
        aujourdhui: rs.filter((r) => new Date(r.created_at) >= auj).length,
        enLigne: valides.filter((p) => p.disponible !== false && presence(p.derniere_activite).enLigne).length,
        actifs: valides.length,
        note: notes.length ? (notes.reduce((a, b) => a + b, 0) / notes.length).toFixed(1).replace('.', ',') : '–',
        jours,
        derniere: derniere.data?.created_at || null,
      });
    })();
  }, []);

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

  const calme = d?.derniere && Date.now() - new Date(d.derniere).getTime() > 24 * 3600 * 1000;
  const max = d ? Math.max(1, ...d.jours.map((j) => j.n)) : 1;
  const AFAIRE = d ? [
    { n: d.aVerifier, nom: 'Prestataires à vérifier', icone: <IdCard />, ton: 'jaune', go: () => aller('prestataires', 'en_attente') },
    { n: d.nouvelles, nom: 'Nouvelles demandes clients', icone: <Inbox />, ton: 'bleu', go: () => aller('requetes') },
    { n: d.devis, nom: 'Devis à valider', icone: <ReceiptText />, ton: 'jaune', go: () => aller('direct') },
    { n: d.retards, nom: 'Missions en retard (plus d\'1 h)', icone: <ClockAlert />, ton: 'rouge', go: () => aller('direct') },
    { n: d.plaintes, nom: 'Réclamations à traiter', icone: <ShieldAlert />, ton: 'rouge', go: () => aller('plaintes') },
  ] : [];
  const urgent = AFAIRE.filter((a) => a.n > 0);

  return (
    <div className="ck">
      <ActiverNotifications />
      <div className="ck-tete">
        <h1>Bonjour, voici la journée</h1>
        {d && (
          <span className={`ck-etat ${calme ? 'attention' : ''}`}>
            <i />
            {!d.derniere ? 'Aucune demande pour le moment' : calme ? `Aucune demande ${depuis(d.derniere)}` : `Tout va bien · dernière demande ${depuis(d.derniere)}`}
          </span>
        )}
      </div>

      <label className="ck-recherche">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un prestataire, un client, une demande (nom, numéro, mot)…" aria-label="Chercher" />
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
            <button key={r.id} className="ck-res" onClick={() => aller('requetes')}>
              <span className="avatar"><Inbox size={18} /></span>
              <span><b>{r.client_nom || 'Client'} · {trouverMetier(r.metier_slug)?.nom || r.metier_slug}</b><small>{r.description.slice(0, 90)} · {depuis(r.created_at)}</small></span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}

      {!d ? <p className="vide">Chargement des chiffres…</p> : (
        <>
          <div className="ck-chiffres">
            <div><b>{d.aujourdhui}</b><span>Demandes aujourd'hui</span></div>
            <div><b>{d.enLigne}</b><span>Prestataires en ligne</span></div>
            <div><b>{d.actifs}</b><span>Prestataires actifs</span></div>
            <div><b>{d.note}</b><span>Note moyenne</span></div>
          </div>

          <div className="ck-deux">
            <section className="carte">
              <h2 className="ck-h2">À faire maintenant</h2>
              {urgent.length === 0 && <p className="petit">Rien d'urgent. Tout est à jour.</p>}
              {urgent.map((a) => (
                <button key={a.nom} className="ck-afaire" onClick={a.go}>
                  <span className={`ck-ic ${a.ton}`}>{a.icone}</span>
                  <span>{a.nom}</span>
                  <b>{a.n}</b>
                </button>
              ))}
            </section>
            <section className="carte">
              <h2 className="ck-h2">Demandes sur 14 jours</h2>
              <div className="ck-barres" role="img" aria-label={`Demandes par jour : ${d.jours.map((j) => j.n).join(', ')}`}>
                {d.jours.map((j) => (
                  <span key={j.j.toISOString()} title={`${j.j.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} : ${j.n}`}>
                    <i style={{ height: `${Math.max(4, (j.n / max) * 100)}%` }} />
                    <small>{j.j.getDate()}</small>
                  </span>
                ))}
              </div>
            </section>
          </div>
        </>
      )}

      <div className="ck-actions">
        {[
          ['prestataires', 'Vérifier', <BadgeCheck key="1" />, 'en_attente'],
          ['requetes', 'Demandes', <Inbox key="2" />],
          ['direct', 'Missions en cours', <Radio key="3" />],
          ['prestataires', 'Prestataires', <HardHat key="4" />, 'tous'],
          ['clients', 'Clients', <Users key="5" />],
          ['plaintes', 'Réclamations', <ShieldAlert key="6" />],
          ['carte', 'Carte', <Map key="7" />],
          ['visites', 'Visites', <BarChart3 key="9" />],
          ['anciennes', 'Anciennes demandes', <Archive key="8" />],
        ].map(([r, nom, ico, filtre]) => (
          <button key={nom} onClick={() => aller(r, filtre)}><span>{ico}</span>{nom}</button>
        ))}
      </div>
    </div>
  );
}
