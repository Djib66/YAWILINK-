'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase, lienWhatsApp, initiales } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { BadgeCertifie } from '@/components/Badges';
import { ArrowLeft, MessageCircle, Search, X } from 'lucide-react';

const LIB = { nouvelle: 'Nouvelle', en_traitement: 'En traitement', assignee: 'Chez le prestataire', terminee: 'Terminée', annulee: 'Annulée' };
const jour = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

// Clients : les membres inscrits (badge bleu possible) puis les anciens clients sans compte
export default function Clients() {
  const [profils, setProfils] = useState(null); // null = chargement ; false = base pas encore mise à jour (0010)
  const [demandes, setDemandes] = useState([]);
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    (async () => {
      const [pr, rq] = await Promise.all([
        supabase.from('profils').select('user_id, nom, telephone, type_compte, certifie, created_at').eq('type_compte', 'client').order('created_at', { ascending: false }),
        supabase.from('requetes').select('id, client_telephone, client_nom, client_user_id, metier_slug, description, statut, created_at')
          .order('created_at', { ascending: false }).limit(2000),
      ]);
      setDemandes(rq.data || []);
      setProfils(pr.error ? false : pr.data || []);
    })();
  }, []);

  const membres = useMemo(() => {
    if (profils === null) return [];
    const ids = new Set((profils || []).map((p) => p.user_id));
    const parCompte = {};
    const parNum = {};
    demandes.forEach((d) => {
      if (d.client_user_id && ids.has(d.client_user_id)) (parCompte[d.client_user_id] ||= []).push(d);
      else (parNum[d.client_telephone] ||= []).push(d);
    });
    const inscrits = (profils || []).map((p) => ({
      cle: p.user_id, nom: p.nom, tel: p.telephone || '', certifie: !!p.certifie, depuis: p.created_at, compte: true, demandes: parCompte[p.user_id] || [],
    }));
    const anciens = Object.entries(parNum).map(([tel, ds]) => ({
      cle: `tel:${tel}`, nom: ds.find((d) => d.client_nom)?.client_nom || null, tel, certifie: false, depuis: ds[ds.length - 1].created_at, compte: false, demandes: ds,
    }));
    const m = q.trim().toLowerCase();
    return [...inscrits, ...anciens].filter((c) => !m || (c.nom || '').toLowerCase().includes(m) || c.tel.includes(m));
  }, [profils, demandes, q]);

  async function certifier(cle, oui) {
    setMsg('');
    const { error } = await supabase.from('profils').update({ certifie: oui }).eq('user_id', cle);
    if (error) { setMsg('Impossible : ' + error.message); return; }
    setProfils((ps) => ps.map((p) => (p.user_id === cle ? { ...p, certifie: oui } : p)));
    setMsg(oui ? 'Badge bleu ajouté.' : 'Badge bleu retiré.');
  }

  const c = ouvert && membres.find((x) => x.cle === ouvert);
  if (c) {
    return (
      <div className="pile" style={{ gap: 14 }}>
        <button className="btn btn-blanc btn-petit ck-retour" onClick={() => { setOuvert(null); setMsg(''); }}><ArrowLeft size={18} /> Clients</button>
        <div className="carte ck-fiche-tete">
          <span className="avatar" style={{ width: 64, height: 64, fontSize: 20 }}>{initiales(c.nom || 'Client')}</span>
          <div className="pile" style={{ gap: 4 }}>
            <h1 style={{ fontSize: 22 }}>{c.nom || 'Client sans nom'}{c.certifie && <BadgeCertifie taille={20} />}</h1>
            {c.tel && <span className="petit"><a href={`tel:${c.tel.replace(/\s/g, '')}`}>{c.tel}</a></span>}
            <span className="petit">{c.compte ? `Inscrit le ${jour(c.depuis)}` : 'Ancien client, sans compte'} · {c.demandes.length} demande(s)</span>
          </div>
        </div>
        {c.compte && (
          <label className="carte ck-verif interrupteur" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <span><BadgeCertifie taille={16} /> Certifié (badge bleu)</span>
            <input type="checkbox" checked={c.certifie} onChange={(e) => certifier(c.cle, e.target.checked)} />
          </label>
        )}
        {msg && <p className="petit" role="status" style={{ color: 'var(--vert-texte)', fontWeight: 600, margin: 0 }}>{msg}</p>}
        {c.tel && <a className="btn btn-blanc btn-petit" style={{ width: 'auto', alignSelf: 'flex-start' }} href={lienWhatsApp(c.tel, 'Bonjour, ici l\'équipe Yawilink.')} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Écrire sur WhatsApp</a>}
        {c.demandes.length === 0 && <p className="vide">Pas encore de demande.</p>}
        {c.demandes.map((d) => (
          <div key={d.id} className="carte" style={{ gap: 6 }}>
            <div className="entete"><b>{trouverMetier(d.metier_slug)?.nom || d.metier_slug}</b><span className="ck-statut gris">{LIB[d.statut] || d.statut}</span></div>
            <p style={{ fontSize: 14, margin: 0 }}>{d.description}</p>
            <span className="petit">{jour(d.created_at)}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="pile" style={{ gap: 14 }}>
      <h1 style={{ fontSize: 24 }}>Clients{profils !== null ? ` · ${membres.length}` : ''}</h1>
      <label className="ck-recherche">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou numéro" aria-label="Chercher un client" />
        {q && <button onClick={() => setQ('')} aria-label="Effacer"><X size={16} /></button>}
      </label>
      {profils === false && <p className="info">La mise à jour de la base « comptes » n'est pas encore collée : seuls les anciens clients s'affichent.</p>}
      {profils === null ? <p className="vide">Chargement…</p> : membres.length === 0 ? <p className="vide">Aucun client pour le moment.</p> : (
        <div className="ck-liste">
          {membres.map((x) => (
            <button key={x.cle} className="ck-membre" onClick={() => setOuvert(x.cle)}>
              <span className="avatar">{initiales(x.nom || 'Client')}</span>
              <span className="ck-membre-txt">
                <b>{x.nom || 'Client sans nom'}{x.certifie && <BadgeCertifie taille={15} />}</b>
                <small>{x.tel || '—'}</small>
                <small>{x.demandes.length ? `Dernière demande le ${jour(x.demandes[0].created_at)}` : `Inscrit le ${jour(x.depuis)}`}</small>
              </span>
              <span className={`ck-statut ${x.compte ? 'vert' : 'gris'}`}>{x.compte ? 'Membre' : 'Sans compte'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
