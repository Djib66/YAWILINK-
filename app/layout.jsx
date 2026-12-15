import './globals.css';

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
