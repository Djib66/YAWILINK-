import './globals.css';

export const metadata = {
  title: 'Yawilink — Un pro vérifié près de vous, 24h/24',
  description: 'Mécanicien, plombier, électricien, soudeur, coiffeur… Appelez Yawilink ou envoyez une photo : on vous envoie le professionnel vérifié le plus proche.',
  manifest: '/manifest.json',
};

export const viewport = { themeColor: '#0B6E4F', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <main className="page">{children}</main>
      </body>
    </html>
  );
}
