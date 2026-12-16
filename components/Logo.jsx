import Link from 'next/link';

// Le symbole Yawilink : repère de carte jaune Kola (« tout près de vous »)
// avec un maillon de chaîne (« link ») : on vous relie à l'artisan le plus proche.
export function SymboleYawilink({ taille = 28, maillon = '#00573A' }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 100 100" style={{ flex: 'none', display: 'block' }}>
      <path d="M50 95S15 62 15 37a35 35 0 0 1 70 0c0 25-35 58-35 58z" fill="#F5B700" />
      <g transform="rotate(-40 50 37)" fill="none" stroke={maillon} strokeWidth="6.5" strokeLinecap="round">
        <rect x="25" y="29" width="30" height="16" rx="8" />
        <rect x="45" y="29" width="30" height="16" rx="8" />
      </g>
    </svg>
  );
}

// Logo complet : symbole + « yawi » « link »
export default function Logo({ sombre = false, taille = 24, lien = '/' }) {
  const contenu = (
    <span style={{ fontFamily: 'var(--titre)', fontWeight: 800, fontSize: taille, letterSpacing: -0.8, display: 'inline-flex', alignItems: 'center', gap: taille * 0.22, lineHeight: 1 }}>
      <SymboleYawilink taille={taille * 1.35} />
      <span>
        <span style={{ color: sombre ? '#fff' : 'var(--encre)' }}>yawi</span>
        <span style={{ color: sombre ? '#7FE0B5' : 'var(--vert)' }}>link</span>
      </span>
    </span>
  );
  if (!lien) return <span aria-label="Yawilink">{contenu}</span>;
  return <Link href={lien} aria-label="Yawilink, accueil" style={{ textDecoration: 'none' }}>{contenu}</Link>;
}
