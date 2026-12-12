import './globals.css';

export const metadata = {
  title: 'Yawilink — Le bon pro, tout près | Artisans vérifiés à Conakry',
  description: 'Mécaniciens, électriciens, plombiers et frigoristes vérifiés près de chez vous à Conakry. Contact direct sur WhatsApp, sans inscription.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Yawilink — Le bon pro, tout près',
    description: 'Trouvez un artisan vérifié près de chez vous à Conakry, en 2 minutes.',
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
