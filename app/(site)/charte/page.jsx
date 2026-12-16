import TexteLegal from '@/components/site/TexteLegal';
import { CHARTE, PAGES_LEGALES } from '@/lib/legal';

export const metadata = {
  title: 'Charte de la communauté · Yawilink',
  description: "Respect, honnêteté des prix, sécurité et contenus interdits sur Yawilink.",
};

export default function Page() {
  return <TexteLegal page={CHARTE} autres={PAGES_LEGALES.filter((p) => p.slug !== 'charte')} />;
}
