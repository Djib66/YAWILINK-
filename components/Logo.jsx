import Link from 'next/link';

// Logo Yawilink : « yawi » + « link », repère jaune Kola sur le i
export default function Logo({ sombre = false, taille = 24, lien = '/' }) {
  const contenu = (
    <span style={{ fontFamily: 'var(--titre)', fontWeight: 800, fontSize: taille, letterSpacing: -0.8, display: 'inline-flex', alignItems: 'center', lineHeight: 1 }}>
      <span style={{ color: sombre ? '#fff' : 'var(--encre)' }}>yaw</span>
      <span style={{ position: 'relative', color: sombre ? '#fff' : 'var(--encre)' }}>
        ı
        <svg aria-hidden="true" width={taille * 0.42} height={taille * 0.52} viewBox="0 0 10 12" style={{ position: 'absolute', left: '50%', top: -taille * 0.34, transform: 'translateX(-50%)' }}>
          <path d="M5 12S0 7.4 0 4.6a5 5 0 0 1 10 0C10 7.4 5 12 5 12z" fill="#F5B700" />
          <circle cx="5" cy="4.6" r="1.8" fill={sombre ? '#00573A' : '#fff'} />
        </svg>
      </span>
      <span style={{ color: sombre ? '#7FE0B5' : 'var(--vert)' }}>link</span>
    </span>
  );
  if (!lien) return <span aria-label="Yawilink">{contenu}</span>;
  return <Link href={lien} aria-label="Yawilink, accueil" style={{ textDecoration: 'none' }}>{contenu}</Link>;
}
