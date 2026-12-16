'use client';
import { useSyncExternalStore } from 'react';
import { ANGLAIS } from '@/lib/anglais';

// Préférences d'affichage gardées sur le téléphone : thème (clair / sombre) et langue (fr / en).
// Le script de la page (app/layout.jsx) les applique avant le premier affichage : pas de flash.
const CLE_THEME = 'yawilink-theme';
const CLE_LANGUE = 'yawilink-langue';
const abonnes = new Set();
const prevenir = () => abonnes.forEach((f) => f());
function abonner(f) {
  abonnes.add(f);
  const stock = (e) => { if (e.key === CLE_THEME || e.key === CLE_LANGUE) f(); };
  window.addEventListener('storage', stock);
  return () => { abonnes.delete(f); window.removeEventListener('storage', stock); };
}

// ---------- Thème ----------
const themeActuel = () => document.documentElement.dataset.theme || 'clair';
export function useTheme() {
  return useSyncExternalStore(abonner, themeActuel, () => 'clair');
}
export function changerTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'sombre' ? '#0F1512' : '#00875A');
  try { localStorage.setItem(CLE_THEME, t); } catch {}
  prevenir();
}

// ---------- Langue ----------
const langueActuelle = () => (document.documentElement.lang === 'en' ? 'en' : 'fr');
export function useLangue() {
  return useSyncExternalStore(abonner, langueActuelle, () => 'fr');
}
export function changerLangue(l) {
  document.documentElement.lang = l;
  try { localStorage.setItem(CLE_LANGUE, l); } catch {}
  prevenir();
}

// Traduit une phrase écrite en français. Les {mots} sont remplacés par les valeurs.
// Une phrase sans traduction reste en français : rien ne casse.
export function traduireTexte(fr, langue, valeurs) {
  let s = fr;
  if (langue === 'en' && fr) {
    const coeur = fr.trim();
    const en = ANGLAIS[coeur];
    if (en !== undefined) s = fr.slice(0, fr.indexOf(coeur)) + en + fr.slice(fr.indexOf(coeur) + coeur.length);
  }
  if (valeurs) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in valeurs ? String(valeurs[k]) : m));
  return s;
}
export function useT() {
  const langue = useLangue();
  return (fr, valeurs) => traduireTexte(fr, langue, valeurs);
}
// Pour les pages serveur : <T>Texte en français</T>
export function T({ children, v }) {
  const langue = useLangue();
  if (children == null || children === false) return null;
  return traduireTexte(String(children), langue, v);
}

