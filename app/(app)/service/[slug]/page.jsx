import Client from './Client';
import { AttendreParametre } from '@/lib/parametre';

// Une page modèle « _ » pour la version statique (zip) ; en ligne normale, toutes les adresses marchent.
export function generateStaticParams() {
  return [{ slug: '_' }];
}

export default function Page() {
  return (
    <AttendreParametre nom="slug">
      <Client />
    </AttendreParametre>
  );
}
