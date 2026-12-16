'use client';
import { useEffect } from 'react';

// Ancienne adresse : tout le monde se connecte maintenant sur /connexion
export default function AncienneConnexion() {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const mode = q.get('mode') === 'connexion' ? '' : '?type=prestataire';
    window.location.replace(`/connexion${mode}`);
  }, []);
  return <p className="vide">Redirection…</p>;
}
