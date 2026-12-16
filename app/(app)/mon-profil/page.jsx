'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { envoyerPhotoPublique } from '@/lib/marketplace';
import { telephoneAffiche } from '@/lib/compte';
import { initialesDe } from '@/components/Carte';
import Retour from '@/components/Retour';
import { T } from '@/lib/affichage';
import { BadgeCheck, Camera, ClipboardList, ShieldCheck } from 'lucide-react';

// Profil du membre : photo, nom, téléphone, e-mail, quartier
export default function MonProfil() {
  const router = useRouter();
  const [moi, setMoi] = useState(null);
  const [p, setP] = useState(null);
  const [complet, setComplet] = useState(true); // false si la base n'a pas encore 0012
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const u = data.user;
      if (!u || u.is_anonymous) { router.replace('/connexion?suite=/mon-profil'); return; }
      setMoi(u);
      let { data: pr, error } = await supabase.from('profils').select('nom, telephone, email, quartier, photo_url, certifie, type_compte').eq('user_id', u.id).maybeSingle();
      if (error) {
        setComplet(false);
        ({ data: pr } = await supabase.from('profils').select('nom, telephone, certifie, type_compte').eq('user_id', u.id).maybeSingle());
      }
      setP({
        nom: pr?.nom || u.user_metadata?.nom || '',
        telephone: pr?.telephone || telephoneAffiche(u.email),
        email: pr?.email || (u.email?.endsWith('@membres.yawilink.app') ? '' : u.email || ''),
        quartier: pr?.quartier || '',
        photo_url: pr?.photo_url || '',
        certifie: !!pr?.certifie,
        type_compte: pr?.type_compte || u.user_metadata?.type_compte || 'client',
        existe: !!pr,
      });
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const champ = (cle) => (e) => setP({ ...p, [cle]: e.target.value });

  async function changerPhoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setErreur(''); setMessage('');
    try { setP({ ...p, photo_url: await envoyerPhotoPublique(moi.id, f) }); setMessage('Photo prête : enregistrez pour la garder.'); }
    catch (ex) { setErreur(ex.message); }
  }

  async function enregistrer(e) {
    e.preventDefault();
    setErreur(''); setMessage('');
    if (p.nom.trim().length < 2) { setErreur('Entrez votre nom.'); return; }
    if (p.telephone.replace(/\D/g, '').length < 8) { setErreur('Entrez un numéro de téléphone valide.'); return; }
    if (p.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim())) { setErreur('Adresse e-mail invalide.'); return; }
    setEnvoi(true);
    const ligne = { user_id: moi.id, nom: p.nom.trim(), telephone: p.telephone.trim(), type_compte: p.type_compte };
    if (complet) Object.assign(ligne, { email: p.email.trim() || null, quartier: p.quartier.trim() || null, photo_url: p.photo_url || null });
    const { error } = await supabase.from('profils').upsert(ligne);
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    setP({ ...p, existe: true });
    setMessage('Profil enregistré.');
  }

  if (!p) return <div className="carte"><T>Chargement…</T></div>;

  return (
    <>
      <Retour secours="/app" />
      <h1><T>Mon profil</T></h1>

      <form className="carte" style={{ gap: 14, padding: 18 }} onSubmit={enregistrer}>
        <div className="moi-tete">
          <label className="moi-photo" aria-label="Changer la photo">
            {p.photo_url ? <img src={p.photo_url} alt="" /> : <span>{initialesDe(p.nom || '?')}</span>}
            {complet && <i><Camera size={14} /></i>}
            {complet && <input type="file" accept="image/*" hidden onChange={changerPhoto} />}
          </label>
          <div>
            <strong style={{ fontSize: 18 }}>{p.nom || '—'} {p.certifie && <BadgeCheck size={18} className="badge-bleu" aria-label="Certifié" />}</strong>
            <div className="petit"><T>{p.type_compte === 'prestataire' ? 'Compte prestataire' : 'Compte client'}</T></div>
          </div>
        </div>

        <div className="champ">
          <label htmlFor="nom"><T>Nom complet</T></label>
          <input id="nom" autoComplete="name" required value={p.nom} onChange={champ('nom')} />
        </div>
        <div className="champ">
          <label htmlFor="tel"><T>Numéro de téléphone</T></label>
          <input id="tel" type="tel" inputMode="tel" autoComplete="tel" required value={p.telephone} onChange={champ('telephone')} />
          <span className="petit"><T>Pour vous connecter, utilisez toujours le numéro donné à l'inscription.</T></span>
        </div>
        {complet && (
          <>
            <div className="champ">
              <label htmlFor="mail"><T>E-mail (facultatif)</T></label>
              <input id="mail" type="email" inputMode="email" autoComplete="email" value={p.email} onChange={champ('email')} />
            </div>
            <div className="champ">
              <label htmlFor="quartier"><T>Quartier (facultatif)</T></label>
              <input id="quartier" autoComplete="address-level3" placeholder="Ex. Kipé, Ratoma" value={p.quartier} onChange={champ('quartier')} />
            </div>
          </>
        )}
        {erreur && <div className="erreur" role="alert"><T>{erreur}</T></div>}
        {message && <div className="info" role="status"><T>{message}</T></div>}
        <button className="btn btn-vert" disabled={envoi}><T>{envoi ? 'Un instant…' : 'Enregistrer'}</T></button>
      </form>

      <div className="carte" style={{ gap: 4 }}>
        {p.type_compte === 'prestataire' && <Link className="menu-lien" href="/pro/profil"><ClipboardList size={18} /> <T>Mon profil et mes services</T></Link>}
        <Link className="menu-lien" href="/mes-demandes"><ClipboardList size={18} /> <T>Mes demandes</T></Link>
        <Link className="menu-lien" href="/confidentialite-donnees"><ShieldCheck size={18} /> <T>Confidentialité et données</T></Link>
      </div>
    </>
  );
}
