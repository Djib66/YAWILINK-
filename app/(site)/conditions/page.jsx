import TexteLegal from '@/components/site/TexteLegal';
import { CONDITIONS, PAGES_LEGALES } from '@/lib/legal';

export const metadata = {
  title: "Conditions d'utilisation · Yawilink",
  description: "Les règles de Yawilink pour les clients et les prestataires : compte, services, code de service, devis, avis, litiges.",
};

export default function Page() {
  return <TexteLegal page={CONDITIONS} autres={PAGES_LEGALES.filter((p) => p.slug !== 'conditions')} />;
}
