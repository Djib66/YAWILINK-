'use client';
import { useEffect } from 'react';

// L'équipe Yawilink se connecte comme tout le monde, sur /connexion
export default function ConnexionEquipe() {
  useEffect(() => { window.location.replace('/connexion'); }, []);
  return <p className="vide">Redirection…</p>;
}
