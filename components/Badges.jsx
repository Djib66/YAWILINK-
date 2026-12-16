// Badges de confiance d'un prestataire : type de compte et vérifications faites par Yawilink
import { BadgeCheck, Building2, ShieldCheck, Award, UserRound } from 'lucide-react';

export function BadgesVerification({ p, compact = false }) {
  if (p.demo) return <span className="badge badge-demo">Profil exemple</span>;
  const liste = [];
  if (p.verif_identite) liste.push(['identite', <ShieldCheck key="i" size={14} />, 'Identité vérifiée']);
  if (p.type_compte === 'entreprise' && p.verif_entreprise) liste.push(['entreprise', <Building2 key="e" size={14} />, 'Entreprise vérifiée']);
  if (p.verif_competences) liste.push(['competences', <Award key="c" size={14} />, 'Compétences vérifiées']);
  if (!liste.length) liste.push(['valide', <BadgeCheck key="v" size={14} />, 'Validé par Yawilink']);
  return (
    <span className="badges">
      {(compact ? liste.slice(0, 2) : liste).map(([cle, ico, texte]) => <span key={cle} className={`badge badge-${cle}`}>{ico} {texte}</span>)}
    </span>
  );
}

export function TypeCompte({ p }) {
  return p.type_compte === 'entreprise'
    ? <span className="type-compte"><Building2 size={14} /> Entreprise{p.entreprise_nom ? ` · ${p.entreprise_nom}` : ''}</span>
    : <span className="type-compte"><UserRound size={14} /> Artisan indépendant</span>;
}

export function Presence({ derniere, disponible = true, info }) {
  if (disponible === false) return <span className="presence indispo"><i /> Indisponible</span>;
  return <span className={`presence ${info.enLigne ? 'on' : ''}`}><i /> {info.texte}</span>;
}
