import { supabase } from '@/lib/supabase';

// Compte client automatique : à la première demande, le téléphone reçoit un compte anonyme
// (Supabase « anonymous sign-in »). Aucun formulaire : le client retrouve ses demandes sur ce téléphone.
export async function assurerSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  const { data: d, error } = await supabase.auth.signInAnonymously();
  if (error) throw new Error('Impossible de créer votre espace client. Vérifiez votre connexion ou appelez-nous.');
  return d.session;
}
