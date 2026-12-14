import { EnTeteSite, PiedDePage } from '@/components/Site';

export default function LayoutSite({ children }) {
  return (
    <>
      <EnTeteSite />
      <main>{children}</main>
      <PiedDePage />
    </>
  );
}
