import './site.css';
import EnTete from '@/components/site/EnTete';
import Pied from '@/components/site/Pied';
import PanneauAppel from '@/components/Appel';

// Site vitrine Yawilink (l'application client est sur /app, les prestataires sur /pro)
export default function LayoutSite({ children }) {
  return (
    <div className="site">
      <EnTete />
      <main>{children}</main>
      <Pied />
      <PanneauAppel />
    </div>
  );
}
