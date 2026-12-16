import Link from 'next/link';
import Logo from '@/components/Logo';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { Telephone, Repere, Horloge } from '@/components/Icones';
import { T } from '@/lib/affichage';

// Pied de page du site. « Connexion admin » tout en bas.
export default function Pied() {
  return (
    <footer className="s-pied">
      <div className="s-conteneur s-pied-haut">
        <div className="s-pied-marque">
          <Logo sombre taille={28} />
          <p><T>La plateforme qui met en relation les habitants de Conakry avec des artisans et prestataires vérifiés, 24h/24.</T></p>
          <a href={lienAppel()} className="s-pied-tel"><Telephone taille={18} /> {TELEPHONE_YAWILINK}</a>
          <span className="s-pied-info"><Horloge taille={16} /> <T>Centre d'appel ouvert 24h/24, 7j/7</T></span>
          <span className="s-pied-info"><Repere taille={16} /> <T>Conakry, République de Guinée</T></span>
        </div>
        <div>
          <h4><T>Clients</T></h4>
          <a href={lienAppel()}><T>Appeler Yawilink</T></a>
          <Link href="/app"><T>Faire une demande en ligne</T></Link>
          <Link href="/services"><T>Tous les services</T></Link>
          <Link href="/comment-ca-marche"><T>Comment ça marche</T></Link>
          <Link href="/mes-demandes"><T>Mes demandes</T></Link>
          <Link href="/garantie"><T>Garantie et réclamations</T></Link>
        </div>
        <div>
          <h4><T>Prestataires</T></h4>
          <Link href="/devenir-prestataire"><T>Devenir prestataire</T></Link>
          <Link href="/connexion"><T>Espace prestataire</T></Link>
          <Link href="/devenir-prestataire#questions"><T>Questions des prestataires</T></Link>
        </div>
        <div>
          <h4><T>Yawilink</T></h4>
          <Link href="/a-propos"><T>À propos</T></Link>
          <Link href="/contact"><T>Contact</T></Link>
          <Link href="/comment-ca-marche#questions"><T>Questions fréquentes</T></Link>
        </div>
      </div>
      <div className="s-conteneur s-pied-bas">
        <span>© {new Date().getFullYear()} Yawilink. Fait en Guinée, pour la Guinée.</span>
        <nav>
          <Link href="/conditions"><T>Conditions d'utilisation</T></Link>
          <Link href="/confidentialite"><T>Confidentialité</T></Link>
          <Link href="/mentions-legales"><T>Mentions légales</T></Link>
          <Link href="/connexion"><T>Se connecter</T></Link>
        </nav>
      </div>
    </footer>
  );
}
