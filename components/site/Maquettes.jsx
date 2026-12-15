import { Coche, Bouclier, Etoile, Repere } from '@/components/Icones';
import { Document } from '@/components/site/Icones';

// Écrans de l'application dessinés en HTML (pas de photo de banque d'images)

export function Telephone({ children, className = '' }) {
  return (
    <div className={`s-tel ${className}`}>
      <div className="s-tel-encoche" />
      <div className="s-tel-ecran">{children}</div>
    </div>
  );
}

// Suivi en direct : carte, prestataire en route, étapes
export function EcranSuivi() {
  return (
    <Telephone>
      <div className="m-barre"><b>Votre demande</b><span className="m-pastille">En direct</span></div>
      <div className="m-carte">
        <svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="300" height="170" fill="#E9F2EC" />
          <path d="M0 120 L300 40" stroke="#fff" strokeWidth="16" />
          <path d="M60 0 L120 170" stroke="#fff" strokeWidth="10" />
          <path d="M200 0 L240 170" stroke="#fff" strokeWidth="8" />
          <path d="M0 60 L300 150" stroke="#fff" strokeWidth="6" />
          <path d="M70 126 C110 110 150 96 190 78 S 240 60 250 52" fill="none" stroke="#00875A" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx="70" cy="126" r="9" fill="#00875A" stroke="#fff" strokeWidth="3" />
          <circle cx="250" cy="52" r="11" fill="#F5B700" stroke="#fff" strokeWidth="3" />
        </svg>
        <span className="m-distance">à 1,4 km · 6 min</span>
      </div>
      <div className="m-presta">
        <span className="m-avatar">MB</span>
        <div className="m-col">
          <b>Mamadou B. · Mécanicien</b>
          <span className="m-gris"><Bouclier taille={13} /> Vérifié · <Etoile taille={13} /> 4,8</span>
        </div>
      </div>
      <ol className="m-etapes">
        <li className="fait"><span><Coche taille={11} /></span>Prestataire trouvé<i>14:02</i></li>
        <li className="actuel"><span /> Le prestataire a bougé<i>14:06</i></li>
        <li><span />Arrivée chez vous</li>
        <li><span />Diagnostic et devis</li>
      </ol>
    </Telephone>
  );
}

// Devis à accepter dans l'application
export function EcranDevis() {
  return (
    <Telephone className="s-tel-petit">
      <div className="m-barre"><b>Devis</b><span className="m-pastille m-jaune">À accepter</span></div>
      <div className="m-devis">
        <div><span>Thermostat</span><b>150 000</b></div>
        <div><span>Liquide de refroidissement</span><b>90 000</b></div>
        <div><span>Main-d'œuvre</span><b>100 000</b></div>
        <div className="m-frais"><span>Frais de service Yawilink</span><b>34 000</b></div>
        <div className="m-total"><span>Total (GNF)</span><b>374 000</b></div>
      </div>
      <span className="m-bouton">J'accepte le devis</span>
      <span className="m-bouton m-bouton-blanc">Refuser</span>
    </Telephone>
  );
}

// Facture reçue dans l'espace client
export function EcranFacture() {
  return (
    <Telephone className="s-tel-petit">
      <div className="m-barre"><b>Facture</b><span className="m-pastille">Reçue</span></div>
      <div className="m-facture">
        <span className="m-ico"><Document taille={22} /></span>
        <b>YL-2026-00042</b>
        <span className="m-gris">Mécanique · Ratoma</span>
        <strong>374 000 GNF</strong>
      </div>
      <ol className="m-etapes">
        <li className="fait"><span><Coche taille={11} /></span>Travaux terminés</li>
        <li className="fait"><span><Coche taille={11} /></span>Facture reçue</li>
        <li><span><Repere taille={11} /></span>Laisser un avis</li>
      </ol>
    </Telephone>
  );
}
