import './site.css';
import EnTete from '@/components/site/EnTete';
import Pied from '@/components/site/Pied';
import PanneauAppel from '@/components/Appel';
import { lireLangue } from '@/lib/langueServeur';

// Site vitrine Yawilink (l'application client est sur /app, les prestataires sur /pro)
export default async function LayoutSite({ children }) {
  const langue = await lireLangue();
  return (
    <div className="site" lang={langue === 'fr' ? 'fr' : langue}>
      <EnTete langue={langue} />
      <main>{children}</main>
      <Pied />
      <PanneauAppel />
    </div>
  );
}
