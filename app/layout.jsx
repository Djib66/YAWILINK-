import './globals.css';

export const metadata = {
  title: 'Yawilink — Le bon pro, tout près, 24h/24 | Conakry',
  description: 'Mécanicien, plombier, électricien, soudeur, coiffeur… Appelez Yawilink ou envoyez une photo : on vous envoie le professionnel vérifié le plus proche.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Yawilink — Le bon pro, tout près',
    description: 'Choisissez un métier, appelez-nous ou envoyez une photo : le pro vérifié le plus proche arrive.',
    locale: 'fr_GN',
    type: 'website',
  },
};

export const viewport = { themeColor: '#00875A', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
