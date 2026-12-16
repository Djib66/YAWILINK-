import Link from 'next/link';
import Logo from '@/components/Logo';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { Telephone, Repere, Horloge } from '@/components/Icones';

// Pied de page du site. « Connexion admin » tout en bas.
export default function Pied() {
  return (
    <footer className="s-pied">
      <div className="s-conteneur s-pied-haut">
        <div className="s-pied-marque">
          <Logo sombre taille={28} />
          <p>La plateforme qui met en relation les habitants de Conakry avec des artisans et prestataires vérifiés, 24h/24.</p>
          <a href={lienAppel()} className="s-pied-tel"><Telephone taille={18} /> {TELEPHONE_YAWILINK}</a>
          <span className="s-pied-info"><Horloge taille={16} /> Centre d'appel ouvert 24h/24, 7j/7</span>
          <span className="s-pied-info"><Repere taille={16} /> Conakry, République de Guinée</span>
        </div>
        <div>
          <h4>Clients</h4>
          <a href={lienAppel()}>Appeler Yawilink</a>
          <Link href="/app">Faire une demande en ligne</Link>
          <Link href="/services">Tous les services</Link>
          <Link href="/comment-ca-marche">Comment ça marche</Link>
          <Link href="/mes-demandes">Mes demandes</Link>
          <Link href="/garantie">Garantie et réclamations</Link>
        </div>
        <div>
          <h4>Prestataires</h4>
          <Link href="/devenir-prestataire">Devenir prestataire</Link>
          <Link href="/pro/connexion?mode=connexion">Espace prestataire</Link>
          <Link href="/devenir-prestataire#questions">Questions des prestataires</Link>
        </div>
        <div>
          <h4>Yawilink</h4>
          <Link href="/a-propos">À propos</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/comment-ca-marche#questions">Questions fréquentes</Link>
        </div>
      </div>
      <div className="s-conteneur s-pied-bas">
        <span>© {new Date().getFullYear()} Yawilink. Fait en Guinée, pour la Guinée.</span>
        <nav>
          <Link href="/conditions">Conditions d'utilisation</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/admin/connexion">Connexion admin</Link>
        </nav>
      </div>
    </footer>
  );
}
