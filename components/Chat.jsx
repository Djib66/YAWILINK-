'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MessageCircle } from 'lucide-react';
import { T } from '@/lib/affichage';

const NOMS = { client: 'Client', prestataire: 'Prestataire', admin: 'Yawilink' };

// Messagerie d'une mission : client, prestataire et équipe Yawilink, en direct
export default function Chat({ requeteId, monRole, titre = 'Messages', vide = 'Aucun message. Posez vos questions ici.' }) {
  const [messages, setMessages] = useState([]);
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const fin = useRef(null);

  useEffect(() => {
    supabase.from('messages').select('*').eq('requete_id', requeteId).order('id').then(({ data }) => setMessages(data || []));
    const canal = supabase.channel(`messages-${requeteId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `requete_id=eq.${requeteId}` },
        (p) => setMessages((ms) => (ms.some((m) => m.id === p.new.id) ? ms : [...ms, p.new])))
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [requeteId]);

  useEffect(() => { fin.current?.scrollIntoView({ block: 'nearest' }); }, [messages.length]);

  async function envoyer(e) {
    e.preventDefault();
    const t = texte.trim();
    if (!t) return;
    setEnvoi(true);
    setErreur('');
    const { data: id, error } = await supabase.rpc('envoyer_message', { p_id: requeteId, p_texte: t });
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    setTexte('');
    // affichage immédiat, même si le temps réel n'est pas activé
    setMessages((ms) => (ms.some((m) => m.id === id) ? ms : [...ms, { id, auteur_role: monRole, texte: t, created_at: new Date().toISOString() }]));
  }

  return (
    <section className="carte chat">
      <h2 className="titre-icone"><MessageCircle size={19} /> {titre}</h2>
      <div className="chat-fil">
        {messages.length === 0 && <p className="petit">{vide}</p>}
        {messages.map((m) => (
          <div key={m.id} className={`bulle ${m.auteur_role === monRole ? 'moi' : ''} ${m.auteur_role === 'admin' ? 'equipe' : ''}`}>
            {m.auteur_role !== monRole && <span className="bulle-auteur">{NOMS[m.auteur_role]}</span>}
            <span style={{ whiteSpace: 'pre-wrap' }}>{m.texte}</span>
            <span className="bulle-heure">{new Date(m.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        ))}
        <div ref={fin} />
      </div>
      {erreur && <div className="erreur">{erreur}</div>}
      <form className="chat-saisie" onSubmit={envoyer}>
        <input type="text" placeholder="Écrire un message…" value={texte} maxLength={2000} onChange={(e) => setTexte(e.target.value)} aria-label="Message" />
        <button className="btn btn-vert btn-petit" style={{ width: 'auto' }} disabled={envoi || !texte.trim()}><T>Envoyer</T></button>
      </form>
    </section>
  );
}
