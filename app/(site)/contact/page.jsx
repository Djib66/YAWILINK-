import Link from 'next/link';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { Bulle, Fleche, Repere, Telephone } from '@/components/Icones';
import { Casque } from '@/components/site/Icones';

export const metadata = {
  title: 'Contact — Yawilink',
  description: 'Contactez Yawilink : centre d\'appel 24h/24, messagerie dans l\'application, Conakry.',
};

export default function Contact() {
  return (
    <>
      <section className="s-entete-page">
        <div className="s-conteneur">
          <span className="s-surtitre">Contact</span>
          <h1>Une question ? Nous sommes là, jour et nuit.</h1>
          <p>Pour une panne ou une urgence, le plus rapide est d'appeler notre centre. Pour une demande en cours, écrivez dans sa messagerie.</p>
        </div>
      </section>
      <section className="s-conteneur" style={{ paddingBottom: 112 }}>
        <div className="s-contact">
          <div className="s-contact-carte vert">
            <Casque taille={32} />
            <h3>Centre d'appel 24h/24</h3>
            <a href={lienAppel()} className="s-gros">{TELEPHONE_YAWILINK}</a>
            <p>Dépannage, demande d'intervention, question sur Yawilink : un conseiller vous répond 7j/7.</p>
            <a href={lienAppel()} className="s-btn s-btn-jaune" style={{ marginTop: 'auto' }}><Telephone taille={18} /> Appeler</a>
          </div>
          <div className="s-contact-carte">
            <span style={{ color: 'var(--vert)' }}><Bulle taille={32} /></span>
            <h3>Une demande en cours ?</h3>
            <p>Ouvrez « Mes demandes » dans l'application : chaque demande a sa messagerie avec le prestataire et notre équipe.</p>
            <Link href="/mes-demandes" className="s-btn s-btn-blanc" style={{ marginTop: 'auto' }}>Mes demandes <Fleche taille={18} /></Link>
          </div>
          <div className="s-contact-carte">
            <span style={{ color: 'var(--vert)' }}><Repere taille={32} /></span>
            <h3>Vous êtes artisan ?</h3>
            <p>Inscrivez-vous en ligne : notre équipe vérifie votre dossier et vous recontacte dans votre espace prestataire.</p>
            <Link href="/devenir-prestataire" className="s-btn s-btn-blanc" style={{ marginTop: 'auto' }}>Devenir prestataire <Fleche taille={18} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
