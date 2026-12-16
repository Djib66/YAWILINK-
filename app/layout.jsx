import './globals.css';
import { IBM_Plex_Sans } from 'next/font/google';
import InstallerApp from '@/components/InstallerApp';
import CompteurVisites from '@/components/CompteurVisites';
import { SCRIPT_AFFICHAGE } from '@/lib/scriptAffichage';

// Police de la plateforme (la même famille que djofi.com), servie par le site lui-même
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--police', display: 'swap' });

export const metadata = {
  title: 'Yawilink · Trouvez le professionnel qu\'il vous faut, en Guinée',
  description: "Réparation, transport, formation, beauté, livraison et bien d'autres services. Comparez les profils, les tarifs et les avis, puis contactez le prestataire de votre choix.",
  manifest: '/manifest.json',
  applicationName: 'Yawilink',
  appleWebApp: { capable: true, title: 'Yawilink', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/icone-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  openGraph: {
    title: 'Yawilink · Trouvez le professionnel qu\'il vous faut',
    description: "Comparez les profils, les tarifs et les avis, puis contactez directement le prestataire de votre choix.",
    locale: 'fr_GN',
    type: 'website',
  },
};

export const viewport = { themeColor: '#00875A', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={plex.variable} data-theme="clair" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: SCRIPT_AFFICHAGE }} /></head>
      <body>{children}<InstallerApp /><CompteurVisites /></body>
    </html>
  );
}
