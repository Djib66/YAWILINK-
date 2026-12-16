import Client from './Client';
import { AttendreParametre } from '@/lib/parametre';

// Une page modèle « _ » pour la version statique (zip) ; en ligne normale, toutes les adresses marchent.
export function generateStaticParams() {
  return [{ id: '_' }];
}

export default function Page() {
  return (
    <AttendreParametre nom="id">
      <Client />
    </AttendreParametre>
  );
}
