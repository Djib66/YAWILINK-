import { WifiOff } from 'lucide-react';

export const metadata = { title: 'Pas de connexion · Yawilink' };

export default function HorsLigne() {
  return (
    <div className="pile" style={{ alignItems: 'center', textAlign: 'center', gap: 14, paddingTop: 40 }}>
      <span className="ico-metier" style={{ width: 72, height: 72, borderRadius: 22, background: 'var(--jaune-clair)', color: '#9A6B00' }}><WifiOff size={34} /></span>
      <h1>Pas de connexion</h1>
      <p className="sous">Vérifiez votre réseau, puis réessayez. Pour une urgence, appelez directement le centre Yawilink : l'appel passe même sans internet.</p>
      <a href="/app" className="btn btn-vert">Réessayer</a>
    </div>
  );
}
