'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Ancienne page de recherche : remplacée par l'accueil de l'application (anciens liens gardés)
export default function Rechercher() {
  const router = useRouter();
  useEffect(() => {
    const metier = new URLSearchParams(window.location.search).get('metier');
    router.replace(metier ? `/service/${metier}` : '/app');
  }, [router]);
  return <p className="vide">Un instant…</p>;
}
