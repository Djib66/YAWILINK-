import TexteLegal from '@/components/site/TexteLegal';
import { MENTIONS, PAGES_LEGALES } from '@/lib/legal';

export const metadata = {
  title: 'Mentions légales · Yawilink',
  description: "Éditeur, hébergement, propriété intellectuelle et droit applicable de Yawilink.",
};

export default function Page() {
  return <TexteLegal page={MENTIONS} autres={PAGES_LEGALES.filter((p) => p.slug !== 'mentions-legales')} />;
}
