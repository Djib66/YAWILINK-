import { EnTeteApp } from '@/components/Site';

export default function LayoutApp({ children }) {
  return (
    <>
      <EnTeteApp />
      <main className="page">{children}</main>
    </>
  );
}
