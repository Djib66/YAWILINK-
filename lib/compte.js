'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// Tout le monde a un compte Yawilink (client, prestataire, équipe).
// On se connecte avec son numéro de téléphone OU son e-mail, et un mot de passe.

// Un numéro devient un identifiant interne : 224621000000@membres.yawilink.app
export function identifiantVersEmail(saisie) {
  const s = String(saisie || '').trim().toLowerCase();
  if (s.includes('@')) return s;
  let n = s.replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  if (n.length === 9) n = '224' + n;
  return n.length >= 8 ? `${n}@membres.yawilink.app` : '';
}
export const estNumero = (saisie) => !String(saisie || '').includes('@');
export function telephoneAffiche(email) {
  const m = /^(\d+)@membres\.yawilink\.app$/.exec(email || '');
  if (!m) return '';
  const n = m[1];
  return n.startsWith('224') ? `+224 ${n.slice(3).replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4')}` : `+${n}`;
}

// Session d'un vrai compte (les anciens comptes anonymes ne comptent pas)
export function useCompte() {
  const [etat, setEtat] = useState({ chargement: true, session: null });
  useEffect(() => {
    const maj = (s) => setEtat({ chargement: false, session: s && !s.user.is_anonymous ? s : null, anonyme: !!s?.user.is_anonymous });
    supabase.auth.getSession().then(({ data }) => maj(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => maj(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);
  return etat;
}

const CLE = (chemin) => `yawilink-brouillon:${chemin}`;

// Avant d'envoyer une demande : il faut un compte. Sinon, on garde ce qui a été écrit
// et on envoie vers la connexion ; au retour, la page retrouve son brouillon.
export async function exigerCompte(brouillon) {
  const { data } = await supabase.auth.getSession();
  if (data.session && !data.session.user.is_anonymous) return data.session;
  const chemin = window.location.pathname;
  try { if (brouillon) sessionStorage.setItem(CLE(chemin), JSON.stringify(brouillon)); } catch { /* rien */ }
  window.location.assign(`/connexion?suite=${encodeURIComponent(chemin)}`);
  throw new Error('Connectez-vous ou créez votre compte pour envoyer votre demande. Ce que vous avez écrit est gardé.');
}

export function lireBrouillon() {
  try {
    const cle = CLE(window.location.pathname);
    const v = sessionStorage.getItem(cle);
    if (!v) return null;
    sessionStorage.removeItem(cle);
    return JSON.parse(v);
  } catch { return null; }
}

// Ancien nom gardé pour compatibilité
export const assurerSession = () => exigerCompte();
