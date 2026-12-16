import Link from 'next/link';
import { FAQ_PROS } from '@/lib/site';
import { METIERS } from '@/lib/metiers';
import { Bouclier, Coche, Fleche, Repere, Etoile } from '@/components/Icones';
import { Document, Personnes, Croissance, Camera, Portefeuille } from '@/components/site/Icones';
import { EcranDevis } from '@/components/site/Maquettes';
import Apparition from '@/components/site/Apparition';

export const metadata = {
  title: 'Devenir prestataire — Yawilink',
  description: 'Artisans de Conakry : recevez des missions près de chez vous, faites vos devis et factures depuis votre téléphone. Inscription gratuite pendant le lancement.',
};

export default function DevenirPrestataire() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur s-split">
          <div>
            <span className="s-surtitre">Pour les artisans et prestataires</span>
            <h1>Développez votre activité avec Yawilink.</h1>
            <p>Mécanicien, électricien, plombier, frigoriste, soudeur, coiffeuse… Recevez des clients de votre quartier et gérez tout depuis votre téléphone : missions, devis, factures et réputation.</p>
            <div className="s-boutons" style={{ marginTop: 32 }}>
              <Link href="/connexion?type=prestataire" className="s-btn s-btn-vert">Créer mon compte prestataire <Fleche taille={18} /></Link>
              <Link href="/connexion" className="s-btn s-btn-blanc">Se connecter</Link>
            </div>
            <div className="s-garanties">
              <span><Coche taille={18} /> Inscription gratuite pendant le lancement</span>
              <span><Coche taille={18} /> {METIERS.length} métiers acceptés</span>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}><EcranDevis /></div>
        </div>
      </section>

      <section className="s-section s-fond-blanc">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Pourquoi nous rejoindre</span>
            <h2>Tout ce qu'il faut pour bien travailler et gagner plus.</h2>
          </Apparition>
          <div className="s-confiance">
            {[
              [<Personnes key="i" />, 'Des missions près de vous', 'Les demandes de votre zone, avec photos, description et position exacte du client.'],
              [<Document key="i" />, 'Devis en une minute', 'Pièces, main-d\'œuvre, déplacement : un devis clair, sans papier, envoyé par l\'application.'],
              [<Portefeuille key="i" />, 'Factures automatiques', 'Numérotées et envoyées au client dès que vous terminez. Votre part est toujours affichée.'],
              [<Croissance key="i" />, 'Votre réputation', 'Badge vérifié, notes et interventions réalisées : les clients vous choisissent en confiance.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-pilier" delai={i * 80}><span className="s-ico">{ico}</span><h3>{titre}</h3><p>{texte}</p></Apparition>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre">Inscription</span>
            <h2>Prêt à recevoir vos premières missions en 4 étapes</h2>
          </Apparition>
          <div className="s-etapes" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            {[
              [<Personnes key="i" taille={24} />, 'Créez votre compte', 'Avec votre e-mail et un mot de passe, depuis votre téléphone.'],
              [<Camera key="i" taille={24} />, 'Complétez votre dossier', 'Métier, zones, photos de vos travaux et pièce d\'identité.'],
              [<Bouclier key="i" taille={24} />, 'Nous vérifions', 'Notre équipe contrôle votre dossier, généralement sous 48 heures.'],
              [<Repere key="i" taille={24} />, 'Recevez des missions', 'Acceptez les demandes, faites vos devis et suivez tout dans votre espace.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-etape" delai={i * 80}>
                <span className="s-etape-num">0{i + 1}</span>
                <span className="s-ico">{ico}</span>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </Apparition>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section s-pro">
        <div className="s-conteneur s-split">
          <div className="s-titre" style={{ marginBottom: 0 }}>
            <span className="s-surtitre">Ce que nous attendons</span>
            <h2>La qualité, c'est ce qui fait revenir les clients.</h2>
            <p>Yawilink protège ses clients, et donc la réputation de tous ses prestataires.</p>
          </div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 18, color: '#fff', fontSize: 17 }}>
            {['Être joignable et répondre vite aux missions', 'Annoncer un devis honnête avant les travaux', 'Prévenir dans l\'application à chaque étape', 'Respecter le client, son domicile et ses biens', 'Garder une bonne note : les plaintes entraînent une suspension'].map((t) => (
              <li key={t} style={{ display: 'flex', gap: 14 }}><span style={{ color: 'var(--jaune)', flex: 'none' }}><Etoile /></span>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="s-section" id="questions">
        <div className="s-conteneur s-faq-grille">
          <div className="s-titre">
            <span className="s-surtitre">Questions des prestataires</span>
            <h2>Vous vous posez des questions ?</h2>
            <div className="s-boutons" style={{ marginTop: 8 }}>
              <Link href="/connexion?type=prestataire" className="s-btn s-btn-vert">Je m'inscris <Fleche taille={18} /></Link>
            </div>
          </div>
          <div className="s-faq">
            {FAQ_PROS.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}
          </div>
        </div>
      </section>
    </>
  );
}
