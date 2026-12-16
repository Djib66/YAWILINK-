import './globals.css';
import { IBM_Plex_Sans } from 'next/font/google';

// Police de la plateforme (la même famille que djofi.com), servie par le site lui-même
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--police', display: 'swap' });

export const metadata = {
  title: 'Yawilink — La solution à votre problème, tout près de vous | Conakry',
  description: "Mécanicien, plombier, électricien, soudeur, coiffeur… Appelez Yawilink ou envoyez une photo : on vous envoie l'artisan vérifié le plus proche.",
  manifest: '/manifest.json',
  openGraph: {
    title: 'Yawilink — La solution à votre problème, tout près de vous',
    description: "Voiture en panne, fuite d'eau, plus de courant, clim, soudure… Appelez-nous : l'artisan vérifié le plus proche arrive.",
    locale: 'fr_GN',
    type: 'website',
  },
};

export const viewport = { themeColor: '#00875A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={plex.variable}>
      <body>{children}</body>
    </html>
  );
}
