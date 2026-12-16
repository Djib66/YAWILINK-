import './globals.css';
import { IBM_Plex_Sans } from 'next/font/google';
import InstallerApp from '@/components/InstallerApp';
import { SCRIPT_AFFICHAGE } from '@/lib/scriptAffichage';

// Police de la plateforme (la même famille que djofi.com), servie par le site lui-même
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--police', display: 'swap' });

export const metadata = {
  title: 'Yawilink — La solution à votre problème, tout près de vous | Conakry',
  description: "Mécanicien, plombier, électricien, soudeur, coiffeur… Appelez Yawilink ou envoyez une photo : on vous envoie l'artisan vérifié le plus proche.",
  manifest: '/manifest.json',
  applicationName: 'Yawilink',
  appleWebApp: { capable: true, title: 'Yawilink', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/icone-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    title: 'Yawilink — La solution à votre problème, tout près de vous',
    description: "Voiture en panne, fuite d'eau, plus de courant, clim, soudure… Appelez-nous : l'artisan vérifié le plus proche arrive.",
    locale: 'fr_GN',
    type: 'website',
  },
};

export const viewport = { themeColor: '#00875A', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={plex.variable} data-theme="clair" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_AFFICHAGE }} /></head>
      <body>{children}<InstallerApp /></body>
    </html>
  );
}
