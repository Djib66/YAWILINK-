import TexteLegal from '@/components/site/TexteLegal';
import { CONFIDENTIALITE, PAGES_LEGALES } from '@/lib/legal';

export const metadata = {
  title: 'Politique de confidentialité · Yawilink',
  description: "Les données utilisées par Yawilink, la position pendant une mission, la durée de conservation et vos droits.",
};

export default function Page() {
  return <TexteLegal page={CONFIDENTIALITE} autres={PAGES_LEGALES.filter((p) => p.slug !== 'confidentialite')} />;
}
