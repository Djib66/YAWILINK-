'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { identifiantVersEmail, estNumero } from '@/lib/compte';
import Retour from '@/components/Retour';
import { BriefcaseBusiness, Eye, EyeOff, Search } from 'lucide-react';

const ERREURS = {
  'Invalid login credentials': 'Numéro (ou e-mail) ou mot de passe incorrect.',
  'User already registered': 'Ce numéro (ou e-mail) a déjà un compte : connectez-vous.',
  'Password should be at least 6 characters.': 'Le mot de passe doit faire au moins 6 caractères.',
};

// Une seule porte d'entrée pour tout le monde : clients, prestataires et équipe Yawilink
export default function Connexion() {
  const [nouveau, setNouveau] = useState(false);
  const [type, setType] = useState('client'); // client | prestataire
  const [nom, setNom] = useState('');
  const [identifiant, setIdentifiant] = useState('');
  const [mdp, setMdp] = useState('');
  const [voirMdp, setVoirMdp] = useState(false);
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  const [suite, setSuite] = useState('');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('mode') === 'inscription') setNouveau(true);
    if (q.get('type') === 'prestataire') { setType('prestataire'); setNouveau(true); }
    const s = q.get('suite');
    if (s && s.startsWith('/') && !s.startsWith('//')) setSuite(s);
  }, []);

  async function valider(e) {
    e.preventDefault();
    setErreur('');
    const email = identifiantVersEmail(identifiant);
    if (!email) { setErreur('Entrez votre numéro de téléphone (ou votre e-mail).'); return; }
    if (nouveau && nom.trim().length < 2) { setErreur('Entrez votre nom.'); return; }
    setAttente(true);
    try {
      // Demandes faites avant d'avoir un compte : elles suivront dans le nouveau compte
      const { data: avant } = await supabase.auth.getSession();
      let secret = null;
      if (avant.session?.user.is_anonymous) {
        const { data } = await supabase.rpc('preparer_transfert');
        secret = data || null;
      }

      const { data, error } = nouveau
        ? await supabase.auth.signUp({ email, password: mdp, options: { data: { nom: nom.trim(), type_compte: type } } })
        : await supabase.auth.signInWithPassword({ email, password: mdp });
      if (error) throw new Error(ERREURS[error.message] || error.message);
      if (!data.session) throw new Error('Compte créé, mais la connexion a échoué. Réessayez de vous connecter.');
      const uid = data.session.user.id;

      if (secret) await supabase.rpc('finir_transfert', { p_secret: secret });
      if (nouveau) {
        await supabase.from('profils').upsert({
          user_id: uid, nom: nom.trim(), type_compte: type, telephone: estNumero(identifiant) ? identifiant.trim() : null,
        });
      }

      // Où aller ensuite
      const [{ data: admin }, { data: presta }] = await Promise.all([
        supabase.from('admins').select('user_id').eq('user_id', uid).maybeSingle(),
        supabase.from('prestataires').select('id').eq('user_id', uid).maybeSingle(),
      ]);
      let cible = suite;
      if (!cible) {
        if (admin) cible = '/admin';
        else if (presta) cible = '/pro';
        else if (type === 'prestataire' || data.session.user.user_metadata?.type_compte === 'prestataire') cible = '/pro/inscription';
        else cible = '/app';
      }
      window.location.assign(cible);
    } catch (ex) {
      setErreur(ex.message);
      setAttente(false);
    }
  }

  return (
    <>
      <Retour secours="/app" />
      <div className="pile" style={{ gap: 6 }}>
        <h1>{nouveau ? 'Créer mon compte' : 'Se connecter'}</h1>
        <p className="sous">{suite ? 'Un compte est nécessaire pour envoyer votre demande et la suivre. Ce que vous avez écrit est gardé.' : nouveau ? 'Un seul compte pour demander un service ou proposer les vôtres.' : 'Avec votre numéro de téléphone (ou votre e-mail) et votre mot de passe.'}</p>
      </div>

      <div className="onglets-compte" role="tablist">
        <button role="tab" aria-selected={!nouveau} className={!nouveau ? 'on' : ''} onClick={() => { setNouveau(false); setErreur(''); }}>Se connecter</button>
        <button role="tab" aria-selected={nouveau} className={nouveau ? 'on' : ''} onClick={() => { setNouveau(true); setErreur(''); }}>Créer un compte</button>
      </div>

      <form className="carte" style={{ gap: 14, padding: 18 }} onSubmit={valider}>
        {nouveau && (
          <div className="choix-compte">
            <button type="button" className={type === 'client' ? 'on' : ''} onClick={() => setType('client')}><Search size={20} />Je cherche un service</button>
            <button type="button" className={type === 'prestataire' ? 'on' : ''} onClick={() => setType('prestataire')}><BriefcaseBusiness size={20} />Je propose mes services</button>
          </div>
        )}
        {nouveau && (
          <div className="champ">
            <label htmlFor="nom">{type === 'prestataire' ? 'Votre nom ou celui de votre entreprise' : 'Votre nom'}</label>
            <input id="nom" autoComplete="name" required value={nom} onChange={(e) => setNom(e.target.value)} />
          </div>
        )}
        <div className="champ">
          <label htmlFor="id">Numéro de téléphone ou e-mail</label>
          <input id="id" inputMode={identifiant.includes('@') ? 'email' : 'tel'} autoComplete="username" placeholder="Ex. 621 00 00 00" required value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} />
        </div>
        <div className="champ">
          <label htmlFor="mdp">Mot de passe</label>
          <div className="mdp">
            <input id="mdp" type={voirMdp ? 'text' : 'password'} autoComplete={nouveau ? 'new-password' : 'current-password'} minLength={6} required value={mdp} onChange={(e) => setMdp(e.target.value)} />
            <button type="button" onClick={() => setVoirMdp(!voirMdp)} aria-label={voirMdp ? 'Cacher le mot de passe' : 'Voir le mot de passe'}>{voirMdp ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
          {nouveau && <span className="petit">6 caractères minimum.</span>}
        </div>
        {erreur && <div className="erreur" role="alert">{erreur}</div>}
        <button className="btn btn-vert" disabled={attente}>{attente ? 'Un instant…' : nouveau ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <p className="petit" style={{ textAlign: 'center' }}>
        {nouveau ? 'Déjà un compte ? ' : 'Pas encore de compte ? '}
        <button className="lien-btn" onClick={() => { setNouveau(!nouveau); setErreur(''); }}>{nouveau ? 'Se connecter' : 'Créer un compte'}</button>
      </p>
      <p className="petit" style={{ textAlign: 'center' }}>Mot de passe oublié ? Contactez Yawilink depuis le menu : on vous aide à le changer.</p>
    </>
  );
}
