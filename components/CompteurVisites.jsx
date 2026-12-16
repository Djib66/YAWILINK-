'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';

// Compte les pages vues (page, appareil, site d'origine), géré par Yawilink sans outil extérieur.
// Les pages de l'administration ne sont pas comptées.
function visiteur() {
  try {
    let v = sessionStorage.getItem('yawilink-visite');
    if (!v) { v = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem('yawilink-visite', v); }
    return v;
  } catch { return null; }
}
function appareil() {
  const l = window.innerWidth;
  return l < 640 ? 'telephone' : l < 1024 ? 'tablette' : 'ordinateur';
}
function origine() {
  try {
    if (!document.referrer) return null;
    const u = new URL(document.referrer);
    return u.host === window.location.host ? null : u.host.replace(/^www\./, '');
  } catch { return null; }
}

export default function CompteurVisites() {
  const chemin = usePathname();
  const premiere = useRef(true);
  useEffect(() => {
    if (!chemin || chemin.startsWith('/admin')) return;
    const o = premiere.current ? origine() : null;
    premiere.current = false;
    const id = setTimeout(() => {
      supabase.rpc('compter_visite', { p_page: chemin, p_origine: o, p_appareil: appareil(), p_visiteur: visiteur() }).then(() => {}, () => {});
    }, 800);
    return () => clearTimeout(id);
  }, [chemin]);
  return null;
}
