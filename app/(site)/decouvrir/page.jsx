import { redirect } from 'next/navigation';

// L'ancienne page de présentation est devenue la page d'accueil du site
export default function Decouvrir() {
  redirect('/');
}
