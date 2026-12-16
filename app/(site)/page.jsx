import Accueil from '@/components/site/Accueil';

export const metadata = {
  title: 'Yawilink · Trouvez le professionnel qu\'il vous faut, en Guinée',
  description: 'Réparation, transport, formation, beauté, livraison et bien d\'autres services. Comparez les profils, les tarifs et les avis, puis contactez directement le prestataire de votre choix.',
};

// Page d'accueil courte : recherche, services, prestataires actifs, invitation à proposer ses services
export default function PageAccueil() {
  return <Accueil />;
}
