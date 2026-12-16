import Link from 'next/link';
import { SOCIETE } from '@/lib/societe';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';

export const metadata = {
  title: 'Mentions légales — Yawilink',
  description: "Qui édite le site Yawilink, où il est hébergé, et vos droits sur vos informations.",
};

// Affiche la valeur si elle est remplie dans lib/societe.js, sinon une case jaune à compléter
function Champ({ valeur, aide }) {
  if (valeur) return <>{valeur}</>;
  return <span className="s-a-remplir" title="À compléter dans lib/societe.js">{aide}</span>;
}

const LIGNES_EDITEUR = [
  ['Nom de la société', 'raisonSociale', 'Nom officiel de la société'],
  ['Forme juridique', 'formeJuridique', 'SARL, SARLU, SA…'],
  ['Capital social', 'capital', 'Montant en GNF'],
  ['Siège', 'adresse', 'Adresse du bureau, commune'],
  ['RCCM', 'rccm', 'Numéro du registre du commerce'],
  ['NIF', 'nif', "Numéro d'identification fiscale"],
  ['Responsable de la publication', 'directeurPublication', 'Nom et fonction'],
  ['E-mail', 'email', 'Adresse e-mail officielle'],
];

export default function MentionsLegales() {
  const champsVides = Object.entries(SOCIETE).filter(([, v]) => !v).length;

  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Informations légales</span>
          <h1>Mentions légales</h1>
          <p>Qui est derrière Yawilink, où le site est hébergé, et comment nous joindre.</p>
        </div>
      </section>

      <section className="s-conteneur s-legal">
        {champsVides > 0 && (
          <p className="s-legal-note">
            Page en cours de finalisation : les cases jaunes seront remplies avec les informations officielles de la société.
          </p>
        )}

        <h2>1. Éditeur du site</h2>
        <p>Le site et l'application Yawilink sont édités par :</p>
        <dl className="s-legal-fiche">
          {LIGNES_EDITEUR.map(([libelle, cle, aide]) => (
            <div key={cle}>
              <dt>{libelle}</dt>
              <dd>
                <Champ valeur={SOCIETE[cle]} aide={aide} />
                {cle === 'adresse' && ', Conakry, République de Guinée'}
              </dd>
            </div>
          ))}
          <div>
            <dt>Téléphone</dt>
            <dd><a href={lienAppel(SOCIETE.telephone || TELEPHONE_YAWILINK)}>{SOCIETE.telephone || TELEPHONE_YAWILINK}</a> (centre d'appel, 24h/24)</dd>
          </div>
        </dl>

        <h2>2. Hébergement</h2>
        <dl className="s-legal-fiche">
          <div>
            <dt>Site internet</dt>
            <dd><Champ valeur={SOCIETE.hebergeurSite} aide="Nom et adresse de l'hébergeur du site" /></dd>
          </div>
          <div>
            <dt>Base de données</dt>
            <dd>Supabase Inc. — <Champ valeur={SOCIETE.adresseSupabase} aide="Adresse officielle (voir supabase.com, page Privacy)" /></dd>
          </div>
          <div>
            <dt>Cartes</dt>
            <dd>Fonds de carte © contributeurs OpenStreetMap</dd>
          </div>
        </dl>

        <h2>3. Rôle de Yawilink</h2>
        <p>
          Yawilink met en relation des clients avec des artisans et prestataires indépendants, vérifiés par notre équipe.
          Les travaux sont réalisés par le prestataire, qui reste responsable de son intervention. Yawilink suit chaque
          mission, vérifie le prix proposé avant qu'il soit envoyé au client et intervient en cas de problème. Le détail
          est dans nos <Link href="/conditions">conditions d'utilisation</Link>.
        </p>

        <h2>4. Propriété intellectuelle</h2>
        <p>
          Le nom Yawilink, le logo, les textes, la présentation du site et de l'application appartiennent à l'éditeur.
          Il est interdit de les copier ou de les réutiliser sans son accord écrit. Les photos envoyées par les clients
          et les prestataires restent leur propriété ; elles servent uniquement au traitement des demandes.
        </p>

        <h2>5. Vos informations personnelles</h2>
        <p>
          Nous utilisons votre numéro, votre position et la description de votre problème uniquement pour traiter votre
          demande. Ils ne sont partagés qu'avec le prestataire envoyé chez vous et ne sont jamais vendus. Vous pouvez
          demander à voir, corriger ou supprimer vos informations en nous appelant ou en écrivant à{' '}
          <Champ valeur={SOCIETE.email} aide="e-mail officiel" />.
        </p>
        <p>
          Texte applicable : <Champ valeur={SOCIETE.texteLoiDonnees} aide="Loi guinéenne sur les données personnelles (à confirmer par un juriste)" />.
          Autorité compétente : <Champ valeur={SOCIETE.autoriteDonnees} aide="Autorité de protection des données (à confirmer)" />.
          Plus de détails dans notre <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>

        <h2>6. Cookies et stockage</h2>
        <p>
          Le site n'utilise pas de cookies publicitaires. Il garde seulement sur votre téléphone ce qui est nécessaire
          pour fonctionner : votre session, pour retrouver vos demandes, et vos préférences d'affichage.
        </p>

        <h2>7. Liens vers d'autres sites</h2>
        <p>
          Le site peut contenir des liens vers d'autres sites (cartes, réseaux sociaux, paiement). Yawilink n'est pas
          responsable de leur contenu.
        </p>

        <h2>8. Droit applicable</h2>
        <p>
          Ces mentions sont soumises au droit guinéen. En cas de désaccord, nous cherchons d'abord une solution à
          l'amiable ; à défaut, les tribunaux compétents de Conakry seront saisis.
        </p>

        <p className="s-legal-maj">
          Dernière mise à jour : <Champ valeur={SOCIETE.dateMiseAJour} aide="date" />
        </p>
      </section>
    </>
  );
}
