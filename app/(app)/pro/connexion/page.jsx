'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Retour from '@/components/Retour';

export default function Connexion() {
  const router = useRouter();
  const [nouveau, setNouveau] = useState(true);
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [attente, setAttente] = useState(false);
  const [equipe, setEquipe] = useState(false); // connexion au back-office Yawilink

  // ?mode=connexion : « Se connecter en tant que prestataire » ; ?espace=admin : équipe Yawilink
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('mode') === 'connexion' || q.get('espace') === 'admin') setNouveau(false);
    if (q.get('espace') === 'admin' || window.location.pathname.startsWith('/admin')) { setEquipe(true); setNouveau(false); }
  }, []);

  async function valider(e) {
    e.preventDefault();
    setErreur(''); setMessage(''); setAttente(true);
    const { data, error } = nouveau
      ? await supabase.auth.signUp({ email, password: mdp })
      : await supabase.auth.signInWithPassword({ email, password: mdp });
    setAttente(false);
    if (error) { setErreur(error.message); return; }
    if (!data.session) { setMessage('Compte créé. Ouvrez l\'e-mail de confirmation, puis connectez-vous.'); setNouveau(false); return; }

    const uid = data.session.user.id;
    const { data: admin } = await supabase.from('admins').select('user_id').eq('user_id', uid).maybeSingle();
    if (admin || equipe) { router.push('/admin'); return; }
    const { data: p } = await supabase.from('prestataires').select('id').eq('user_id', uid).maybeSingle();
    router.push(p ? '/pro' : '/pro/inscription');
  }

  return (
    <>
      <Retour secours="/" />
      <span className="surtitre">{equipe ? 'Back-office Yawilink' : 'Espace prestataire'}</span>
      <div className="pile" style={{ gap: 8 }}>
        <h1>{equipe ? 'Connexion de l\'équipe' : nouveau ? 'Recevez des clients près de chez vous' : 'Connexion prestataire'}</h1>
        <p className="sous">{equipe ? 'Réservé à l\'équipe Yawilink.' : nouveau ? 'Créez votre compte, puis remplissez votre dossier. Yawilink le vérifie avant de vous envoyer des missions.' : 'Accédez à vos missions.'}</p>
      </div>
      <form className="carte" style={{ gap: 14, padding: 18 }} onSubmit={valider}>
        <div className="champ">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="mdp">Mot de passe</label>
          <input id="mdp" type="password" autoComplete={nouveau ? 'new-password' : 'current-password'} minLength={6} required value={mdp} onChange={(e) => setMdp(e.target.value)} />
        </div>
        {erreur && <div className="erreur">{erreur}</div>}
        {message && <div className="info">{message}</div>}
        <button className="btn btn-vert" disabled={attente}>{nouveau ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <button className="btn btn-blanc" onClick={() => { setNouveau(!nouveau); setErreur(''); setMessage(''); }}>
        {nouveau ? 'J\'ai déjà un compte' : 'Créer un compte'}
      </button>
    </>
  );
}
