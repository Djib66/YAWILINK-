import Espace from '@/components/Espace';

// Client, prestataire et back-office : chacun a son en-tête et ses onglets (voir components/Espace.jsx)
export default function LayoutApp({ children }) {
  return <Espace>{children}</Espace>;
}
