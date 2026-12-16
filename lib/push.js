'use client';
import { supabase } from '@/lib/supabase';

// Notifications sur le téléphone, même application fermée (Web Push).
// Clé publique d'envoi : elle peut être publique. La clé privée reste dans la base, jamais dans le dépôt.
export const CLE_PUBLIQUE_PUSH = 'BFb9IieOOuIojM9mJ0vnIx8WMyb1TMGqeDsKvkoifEM4WYn9hrjKkDmuaQTiUIYGbD93ZtBB2DS9ex2K4vYBVg8';

function enOctets(base64) {
  const b = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const brut = atob(b);
  return Uint8Array.from(brut, (c) => c.charCodeAt(0));
}

const estIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const estInstallee = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

// 'actif' | 'inactif' | 'refuse' | 'installer' (iPhone : ajouter d'abord à l'écran d'accueil) | 'impossible'
export async function etatPush() {
  if (typeof window === 'undefined') return 'impossible';
  if (estIphone() && !estInstallee()) return 'installer';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'impossible';
  if (Notification.permission === 'denied') return 'refuse';
  const reg = await navigator.serviceWorker.getRegistration();
  const abo = reg && (await reg.pushManager.getSubscription());
  return abo && Notification.permission === 'granted' ? 'actif' : 'inactif';
}

export async function activerPush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notifications refusées. Autorisez-les dans les réglages du téléphone.');
  const reg = await navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready);
  let abo = await reg.pushManager.getSubscription();
  if (!abo) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enOctets(CLE_PUBLIQUE_PUSH) });
  const j = abo.toJSON();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error('Connectez-vous pour activer les notifications.');
  const { error } = await supabase.rpc('enregistrer_abonnement_push', {
    p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_appareil: navigator.userAgent.slice(0, 120),
  });
  if (error) throw new Error('Activation impossible pour le moment. Réessayez plus tard.');
}

export async function desactiverPush() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const abo = reg && (await reg.pushManager.getSubscription());
  if (!abo) return;
  await supabase.from('abonnements_push').delete().eq('endpoint', abo.endpoint);
  await abo.unsubscribe();
}
