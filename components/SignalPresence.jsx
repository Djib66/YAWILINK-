'use client';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

// Tant que l'application du prestataire est ouverte, elle signale « en ligne » chaque minute.
// Les clients et le back-office voient ainsi « En ligne » ou « Vu il y a 12 min ».
export default function SignalPresence() {
  useEffect(() => {
    let arret = false;
    async function signaler() {
      if (arret || document.visibilityState !== 'visible') return;
      const { data } = await supabase.auth.getSession();
      if (data.session && !data.session.user.is_anonymous) supabase.rpc('signaler_presence').then(() => {}, () => {});
    }
    signaler();
    const minuteur = setInterval(signaler, 60000);
    document.addEventListener('visibilitychange', signaler);
    return () => { arret = true; clearInterval(minuteur); document.removeEventListener('visibilitychange', signaler); };
  }, []);
  return null;
}
