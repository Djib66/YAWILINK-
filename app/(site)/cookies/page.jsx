import TexteLegal from '@/components/site/TexteLegal';
import { COOKIES, PAGES_LEGALES } from '@/lib/legal';

export const metadata = {
  title: 'Cookies et stockage · Yawilink',
  description: "Yawilink n'utilise aucun cookie publicitaire : seulement ce qui est nécessaire au fonctionnement.",
};

export default function Page() {
  return <TexteLegal page={COOKIES} autres={PAGES_LEGALES.filter((p) => p.slug !== 'cookies')} />;
}
