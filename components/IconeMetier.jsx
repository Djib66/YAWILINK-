// Icône dessinée (au trait) de chaque métier, à la place des émojis.
// Elle s'affiche dans un carré arrondi aux couleurs de la catégorie.
import {
  Wrench, Disc3, Truck, BatteryCharging, Zap, Droplets, Flame, BrickWall, Hammer, PaintRoller, Grid3x3,
  AppWindow, KeyRound, Snowflake, PlugZap, Tv, Smartphone, Laptop, Sun, Scissors, Sparkles, Shirt, Brush,
  ChefHat, Camera, Package, Toilet, Bike, BriefcaseBusiness,
} from 'lucide-react';
import { METIERS } from '@/lib/metiers';

const ICONES = {
  mecanique: Wrench, vulcanisation: Disc3, remorquage: Truck, 'electricite-auto': BatteryCharging,
  electricite: Zap, plomberie: Droplets, soudure: Flame, maconnerie: BrickWall, menuiserie: Hammer,
  peinture: PaintRoller, carrelage: Grid3x3, vitrerie: AppWindow, serrurerie: KeyRound, climatisation: Snowflake,
  'groupe-electrogene': PlugZap, electromenager: Tv, telephone: Smartphone, informatique: Laptop, solaire: Sun,
  coiffure: Scissors, tresses: Sparkles, couture: Shirt, esthetique: Sparkles, menage: Brush, cuisine: ChefHat,
  photographe: Camera, demenagement: Package, 'vidange-fosse': Toilet, livraison: Bike,
};

// Une teinte par catégorie, prise dans la charte existante
const TEINTES = {
  auto: ['#E8F0FE', '#1D4ED8'],
  maison: ['#E1F3EA', '#00875A'],
  appareils: ['#FFF3CC', '#9A6B00'],
  personne: ['#FCE7F3', '#BE185D'],
  services: ['#EDE9FE', '#6D28D9'],
};

export function iconeDe(slug) {
  return ICONES[slug] || BriefcaseBusiness;
}

export default function IconeMetier({ slug, taille = 40, nu = false, className = '' }) {
  const Ico = iconeDe(slug);
  const cat = METIERS.find((m) => m.slug === slug)?.categorie;
  const [fond, trait] = TEINTES[cat] || TEINTES.maison;
  if (nu) return <Ico size={Math.round(taille * 0.55)} strokeWidth={1.8} aria-hidden />;
  return (
    <span className={`ico-metier ${className}`} aria-hidden
      style={{ width: taille, height: taille, borderRadius: Math.round(taille * 0.3), background: fond, color: trait }}>
      <Ico size={Math.round(taille * 0.52)} strokeWidth={1.8} />
    </span>
  );
}
