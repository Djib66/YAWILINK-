'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

export default function Connexion() {
  const router = useRouter();
  const [nouveau, setNouveau] = useState(true);
  const [email, setEmail] = useState('');
  const [mdp, setMdp] = useState('');
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');
  const [attente, setAttente] = useState(false);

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
    if (admin) { router.push('/admin'); return; }
    const { data: p } = await supabase.from('prestataires').select('id').eq('user_id', uid).maybeSingle();
    router.push(p ? '/pro' : '/pro/inscription');
  }

  return (
    <>
      <Link href="/" className="logo">Yawilink <span>· Espace pro</span></Link>
      <div className="pile" style={{ gap: 8 }}>
        <h1>{nouveau ? 'Recevez des clients près de chez vous' : 'Connexion'}</h1>
        <p className="sous">{nouveau ? 'Créez votre compte, puis remplissez votre dossier.' : 'Accédez à vos demandes.'}</p>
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
