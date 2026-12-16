'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase, lienWhatsApp, masquerNumero, initiales } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { ArrowLeft, Eye, MessageCircle, Search, X } from 'lucide-react';

const LIB = { nouvelle: 'Nouvelle', en_traitement: 'En traitement', assignee: 'Chez le prestataire', terminee: 'Terminée', annulee: 'Annulée' };
const jour = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });

// Clients : regroupés par numéro de téléphone, à partir de leurs demandes
export default function Clients() {
  const [demandes, setDemandes] = useState(null);
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(null);
  const [voir, setVoir] = useState(false);

  useEffect(() => {
    supabase.from('requetes').select('id, client_telephone, client_nom, client_user_id, metier_slug, description, statut, created_at')
      .order('created_at', { ascending: false }).limit(2000)
      .then(({ data }) => setDemandes(data || []));
  }, []);

  const clients = useMemo(() => {
    const parNum = {};
    (demandes || []).forEach((d) => {
      const c = (parNum[d.client_telephone] ||= { tel: d.client_telephone, nom: null, demandes: [], compte: false });
      c.nom ||= d.client_nom;
      c.compte ||= !!d.client_user_id;
      c.demandes.push(d);
    });
    const m = q.trim().toLowerCase();
    return Object.values(parNum).filter((c) => !m || (c.nom || '').toLowerCase().includes(m) || c.tel.includes(m));
  }, [demandes, q]);

  const c = ouvert && clients.find((x) => x.tel === ouvert);
  if (c) {
    return (
      <div className="pile" style={{ gap: 14 }}>
        <button className="btn btn-blanc btn-petit ck-retour" onClick={() => { setOuvert(null); setVoir(false); }}><ArrowLeft size={18} /> Clients</button>
        <div className="carte ck-fiche-tete">
          <span className="avatar" style={{ width: 64, height: 64, fontSize: 20 }}>{initiales(c.nom || 'Client')}</span>
          <div className="pile" style={{ gap: 4 }}>
            <h1 style={{ fontSize: 22 }}>{c.nom || 'Client sans nom'}</h1>
            <span className="petit">{voir ? c.tel : masquerNumero(c.tel)} <button className="lien-btn" onClick={() => setVoir(!voir)}><Eye size={14} /> {voir ? 'Cacher' : 'Voir'}</button></span>
            <span className="petit">{c.demandes.length} demande(s) · client depuis le {jour(c.demandes[c.demandes.length - 1].created_at)}</span>
          </div>
        </div>
        <a className="btn btn-blanc btn-petit" style={{ width: 'auto', alignSelf: 'flex-start' }} href={lienWhatsApp(c.tel, 'Bonjour, ici l\'équipe Yawilink.')} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Écrire sur WhatsApp</a>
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
      <h1 style={{ fontSize: 24 }}>Clients{demandes ? ` · ${clients.length}` : ''}</h1>
      <label className="ck-recherche">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou numéro" aria-label="Chercher un client" />
        {q && <button onClick={() => setQ('')} aria-label="Effacer"><X size={16} /></button>}
      </label>
      {!demandes ? <p className="vide">Chargement…</p> : clients.length === 0 ? <p className="vide">Aucun client pour le moment.</p> : (
        <div className="ck-liste">
          {clients.map((x) => (
            <button key={x.tel} className="ck-membre" onClick={() => setOuvert(x.tel)}>
              <span className="avatar">{initiales(x.nom || 'Client')}</span>
              <span className="ck-membre-txt">
                <b>{x.nom || 'Client sans nom'}</b>
                <small>{masquerNumero(x.tel)}</small>
                <small>Dernière demande le {jour(x.demandes[0].created_at)}</small>
              </span>
              <span className="ck-statut gris">{x.demandes.length} demande{x.demandes.length > 1 ? 's' : ''}</span>
            </button>
          ))}
        </div>
      )}
      <p className="petit">Les clients n'ont pas encore de compte avec mot de passe : ils sont regroupés par numéro de téléphone.</p>
    </div>
  );
}
