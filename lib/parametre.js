'use client';
import { useSyncExternalStore } from 'react';
import { useParams } from 'next/navigation';

const sAbonner = () => () => {};
const dernierMorceau = () => {
  const m = window.location.pathname.replace(/\/+$/, '').split('/');
  return decodeURIComponent(m[m.length - 1] || '');
};

// Lit un paramètre de l'adresse (/p/[id], /mission/[token]…).
// Dans la version « zip » (site statique), une seule page modèle « _ » sert pour
// toutes les adresses : on lit alors la vraie valeur dans la barre d'adresse,
// juste après l'affichage initial (pas de décalage entre la page reçue et React).
export function useParametre(nom) {
  const valeur = useParams()?.[nom];
  const modele = valeur === '_';
  const reelle = useSyncExternalStore(sAbonner, () => (modele ? dernierMorceau() : valeur), () => valeur);
  return modele ? (reelle === '_' ? undefined : reelle) : valeur;
}

// N'affiche la page qu'une fois le vrai paramètre connu (version zip seulement ;
// en ligne normale, la page s'affiche tout de suite).
export function AttendreParametre({ nom, children }) {
  return useParametre(nom) === undefined ? null : children;
}
