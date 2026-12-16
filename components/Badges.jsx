// Badges de confiance d'un prestataire : type de compte et vérifications faites par Yawilink
import { BadgeCheck, Building2, ShieldCheck, Award, UserRound } from 'lucide-react';
import { T } from '@/lib/affichage';

export function BadgesVerification({ p, compact = false }) {
  if (p.demo) return <span className="badge badge-demo"><T>Profil exemple</T></span>;
  const liste = [];
  if (p.verif_identite) liste.push(['identite', <ShieldCheck key="i" size={14} />, 'Identité vérifiée']);
  if (p.type_compte === 'entreprise' && p.verif_entreprise) liste.push(['entreprise', <Building2 key="e" size={14} />, 'Entreprise vérifiée']);
  if (p.verif_competences) liste.push(['competences', <Award key="c" size={14} />, 'Compétences vérifiées']);
  if (!liste.length) liste.push(['valide', <BadgeCheck key="v" size={14} />, 'Validé par Yawilink']);
  return (
    <span className="badges">
      {(compact ? liste.slice(0, 2) : liste).map(([cle, ico, texte]) => <span key={cle} className={`badge badge-${cle}`}>{ico} <T>{texte}</T></span>)}
    </span>
  );
}

export function TypeCompte({ p }) {
  return p.type_compte === 'entreprise'
    ? <span className="type-compte"><Building2 size={14} /> <T>Entreprise</T>{p.entreprise_nom ? ` · ${p.entreprise_nom}` : ''}</span>
    : <span className="type-compte"><UserRound size={14} /> <T>Artisan indépendant</T></span>;
}

export function Presence({ derniere, disponible = true, info }) {
  if (disponible === false) return <span className="presence indispo"><i /> <T>Indisponible</T></span>;
  return <span className={`presence ${info.enLigne ? 'on' : ''}`}><i /> <T v={info.v}>{info.cle}</T></span>;
}

// Badge bleu « certifié » (donné par l'équipe Yawilink), comme sur les grands réseaux
export function BadgeCertifie({ taille = 18, titre = 'Certifié par Yawilink' }) {
  return (
    <svg className="badge-bleu" width={taille} height={taille} viewBox="0 0 24 24" role="img" aria-label={titre}>
      <title>{titre}</title>
      <path fill="#1D9BF0" d="M12 1.5l2.4 1.8 3-.2 1 2.8 2.6 1.6-.6 2.9 1.3 2.7-2.2 2 .1 3-2.9.7-1.4 2.6-2.9-.8L12 22.5l-2.4-1.8-3 .2-1-2.8L3 16.5l.6-2.9-1.3-2.7 2.2-2-.1-3 2.9-.7L8.7 2.6l2.9.8z" />
      <path fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" d="M7.6 12.3l3 3 5.8-6" />
    </svg>
  );
}
