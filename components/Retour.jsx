'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

// Bouton retour, en haut de chaque page intérieure.
// Avec href : va à cette page. Sans href : revient à la page précédente (ou à « secours »).
export default function Retour({ href, onClick, secours = '/app', label = 'Retour' }) {
  const router = useRouter();
  const icone = <ArrowLeft size={20} strokeWidth={2.2} aria-hidden />;
  if (onClick) return <button type="button" className="retour" onClick={onClick} aria-label={label}>{icone}</button>;
  if (href) return <Link href={href} className="retour" aria-label={label}>{icone}</Link>;
  const revenir = () => (window.history.length > 1 ? router.back() : router.push(secours));
  return <button type="button" className="retour" onClick={revenir} aria-label={label}>{icone}</button>;
}
