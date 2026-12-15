import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { DESCRIPTIONS_CATEGORIES, COMMUNES, FAQ_CLIENTS } from '@/lib/site';
import { Bouclier, Bulle, Coche, Etoile, Fleche, Horloge, Repere, Route, Telephone } from '@/components/Icones';
import { IconeCategorie, Camera, Document, Portefeuille, Personnes, Cadenas, Casque, Croissance } from '@/components/site/Icones';
import { EcranSuivi, EcranDevis, EcranFacture } from '@/components/site/Maquettes';
import Apparition from '@/components/site/Apparition';

export const metadata = {
  title: 'Yawilink — Le bon pro, tout près. Artisans vérifiés à Conakry, 24h/24',
  description: 'Mécanicien, plombier, électricien, frigoriste, coiffeur… Yawilink vous envoie le professionnel vérifié le plus proche. Suivi en direct, devis avant travaux, facture dans l\'application.',
};

const POPULAIRES = ['mecanique', 'electricite', 'plomberie', 'climatisation', 'vulcanisation', 'groupe-electrogene', 'soudure', 'menuiserie', 'coiffure', 'menage'];

export default function Accueil() {
  return (
    <>
      {/* ================= Hero ================= */}
      <section className="s-hero">
        <div className="s-conteneur s-hero-grille">
          <div>
            <span className="s-badge-lancement"><b>Nouveau</b> Lancement à Conakry</span>
            <h1>Le bon pro,<br /><span className="s-vert">tout près</span> de chez vous.</h1>
            <p className="s-hero-texte">
              Un problème de voiture, d'eau, de courant ou de clim ? Yawilink vous envoie l'artisan vérifié le plus proche.
              Suivez son arrivée en direct, acceptez le devis avant les travaux et recevez la facture dans l'application.
            </p>
            <div className="s-boutons">
              <Link href="/app" className="s-btn s-btn-vert">Trouver un pro <Fleche taille={18} /></Link>
              <a href={lienAppel()} className="s-btn s-btn-blanc"><Telephone taille={18} /> Appeler 24h/24</a>
            </div>
            <div className="s-garanties">
              <span><Bouclier taille={18} /> Artisans vérifiés</span>
              <span><Coche taille={18} /> Sans inscription</span>
              <span><Horloge taille={18} /> 7j/7, 24h/24</span>
            </div>
          </div>
          <div className="s-hero-visuel">
            <div className="s-hero-halo" />
            <EcranSuivi />
            <div className="s-flottant s-flottant-1">
              <span className="s-ico-rond"><Bouclier taille={20} /></span>
              <div><b>Identité vérifiée</b><span>Dossier contrôlé par Yawilink</span></div>
            </div>
            <div className="s-flottant s-flottant-2 jaune">
              <span className="s-ico-rond"><Document taille={20} /></span>
              <div><b>Devis reçu</b><span>Acceptez avant les travaux</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= Chiffres ================= */}
      <section className="s-conteneur">
        <Apparition className="s-chiffres">
          <div><b>{METIERS.length}</b><span>métiers disponibles</span></div>
          <div><b>24h/24</b><span>centre d'appel, 7j/7</span></div>
          <div><b>5</b><span>communes de Conakry</span></div>
          <div><b>0 GNF</b><span>pour faire une demande</span></div>
        </Apparition>
      </section>

      {/* ================= Services ================= */}
      <section className="s-section" id="services">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Nos services</span>
            <h2>Tous les métiers du quotidien, <span className="s-souligne">au même endroit</span>.</h2>
            <p>De la panne de voiture à la coupure de courant, en passant par la coiffure à domicile : un seul numéro, une seule application.</p>
          </Apparition>
          <div className="s-categories">
            {CATEGORIES.map((c, i) => (
              <Apparition key={c.id} delai={i * 70}>
                <Link href={`/services#${c.id}`} className="s-categorie" style={{ height: '100%' }}>
                  <span className="s-ico"><IconeCategorie id={c.id} taille={26} /></span>
                  <h3>{c.nom}</h3>
                  <p>{DESCRIPTIONS_CATEGORIES[c.id]}</p>
                </Link>
              </Apparition>
            ))}
          </div>
          <Apparition className="s-puces-metiers">
            {POPULAIRES.map((slug) => {
              const m = METIERS.find((x) => x.slug === slug);
              return <Link key={slug} href={`/service/${slug}`} className="s-puce">{m.nom}</Link>;
            })}
            <Link href="/services" className="s-puce" style={{ fontWeight: 700, color: 'var(--vert)' }}>Voir les {METIERS.length} métiers <Fleche taille={16} /></Link>
          </Apparition>
        </div>
      </section>

      {/* ================= Comment ça marche ================= */}
      <section className="s-section s-fond-blanc" id="comment">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre">Comment ça marche</span>
            <h2>Un artisan chez vous en 3 étapes</h2>
            <p>Pas de compte à créer, pas de numéro à chercher : vous expliquez, on s'occupe du reste.</p>
          </Apparition>
          <div className="s-etapes">
            {[
              [<Camera key="i" taille={24} />, 'Expliquez votre problème', 'Appelez notre centre 24h/24, ou décrivez la panne en quelques mots avec une photo. Votre position est ajoutée automatiquement.'],
              [<Route key="i" taille={24} />, 'Le pro le plus proche arrive', 'Nous choisissons l\'artisan vérifié le plus proche. Vous êtes prévenu dès qu\'il part et vous suivez son trajet sur la carte.'],
              [<Document key="i" taille={24} />, 'Devis, travaux, facture', 'Il fait le diagnostic et vous envoie un devis détaillé. Vous acceptez, il travaille, la facture arrive dans votre application.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-etape" delai={i * 100}>
                <span className="s-etape-num">0{i + 1}</span>
                <span className="s-ico">{ico}</span>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </Apparition>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Tout dans l'application ================= */}
      <section className="s-section">
        <div className="s-conteneur s-split">
          <Apparition>
            <div className="s-titre" style={{ marginBottom: 24 }}>
              <span className="s-surtitre">L'application</span>
              <h2>Tout se passe dans l'application. Du début à la fin.</h2>
              <p>Plus besoin de relancer au téléphone ou de chercher un papier : chaque étape s'affiche en direct sur votre écran.</p>
            </div>
            <div className="s-liste-fonctions">
              <div className="s-fonction"><span className="s-ico"><Route /></span><div><h3>Suivi en direct</h3><p>Le prestataire a bougé, il arrive, il est là : vous le voyez sur la carte et vous confirmez son arrivée.</p></div></div>
              <div className="s-fonction"><span className="s-ico"><Document /></span><div><h3>Devis avant les travaux</h3><p>Pièces, main-d'œuvre et déplacement détaillés. Rien ne commence sans votre accord.</p></div></div>
              <div className="s-fonction"><span className="s-ico"><Bulle /></span><div><h3>Messagerie</h3><p>Échangez avec le prestataire et notre équipe sans donner votre numéro à tout le monde.</p></div></div>
              <div className="s-fonction"><span className="s-ico"><Portefeuille /></span><div><h3>Facture dans votre espace</h3><p>Numérotée, imprimable, toujours disponible. Paiement Mobile Money bientôt intégré.</p></div></div>
            </div>
          </Apparition>
          <Apparition className="s-duo" delai={120}>
            <div className="s-duo-fond" />
            <EcranDevis />
            <EcranFacture />
          </Apparition>
        </div>
      </section>

      {/* ================= Confiance ================= */}
      <section className="s-section s-fond-blanc">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Confiance et sécurité</span>
            <h2>On ne fait pas entrer n'importe qui chez vous.</h2>
            <p>La confiance du bouche-à-oreille, avec en plus des contrôles, un suivi et une équipe qui répond jour et nuit.</p>
          </Apparition>
          <div className="s-confiance">
            {[
              [<Bouclier key="i" />, 'Identité vérifiée', 'Pièce d\'identité et photos de travaux contrôlées par notre équipe avant la première mission.'],
              [<Etoile key="i" />, 'Avis réels', 'Seuls les clients servis peuvent noter. Les prestataires qui reçoivent des plaintes sont suspendus.'],
              [<Cadenas key="i" />, 'Vos données protégées', 'Votre numéro et votre position ne sont partagés qu\'avec le prestataire choisi pour votre demande.'],
              [<Casque key="i" />, 'Une équipe 24h/24', 'Chaque mission est suivie en direct par notre back-office. Un souci ? On intervient tout de suite.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-pilier" delai={i * 80}>
                <span className="s-ico">{ico}</span>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </Apparition>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Prix transparents ================= */}
      <section className="s-section">
        <div className="s-conteneur">
          <Apparition className="s-prix">
            <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <span className="s-surtitre" style={{ color: 'var(--jaune)' }}>Prix transparents</span>
              <h2>Vous savez combien vous payez. Avant que ça commence.</h2>
              <p>Faire une demande est gratuit. Le prix des travaux est fixé par le devis du prestataire, vérifié par Yawilink, et accepté par vous.</p>
              <div className="s-moyens">
                <span className="s-moyen">Orange Money<small>bientôt</small></span>
                <span className="s-moyen">MTN MoMo<small>bientôt</small></span>
                <span className="s-moyen">Espèces</span>
              </div>
            </div>
            <ul>
              <li><Coche /> Demande et mise en relation gratuites</li>
              <li><Coche /> Devis détaillé ligne par ligne, en francs guinéens</li>
              <li><Coche /> Frais de service Yawilink affichés à part, jamais cachés</li>
              <li><Coche /> Aucun travail sans votre accord sur le devis</li>
              <li><Coche /> Facture numérotée envoyée dans votre application</li>
            </ul>
          </Apparition>
        </div>
      </section>

      {/* ================= Prestataires ================= */}
      <section className="s-section s-pro" id="pro">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Vous êtes artisan ?</span>
            <h2>Plus de clients, moins de temps perdu.</h2>
            <p>Rejoignez Yawilink : recevez des missions près de chez vous, faites vos devis et vos factures depuis votre téléphone, et construisez votre réputation.</p>
          </Apparition>
          <div className="s-avantages">
            {[
              [<Personnes key="i" taille={28} />, 'Des clients près de vous', 'Nous vous envoyons les demandes de votre zone, avec la description, les photos et la position du client.'],
              [<Document key="i" taille={28} />, 'Devis et factures pros', 'Créez un devis propre en une minute. La facture se génère toute seule à la fin des travaux.'],
              [<Croissance key="i" taille={28} />, 'Une réputation qui grandit', 'Badge « vérifié », note des clients et historique de vos interventions : vos clients vous font confiance.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-avantage" delai={i * 80}>
                <span className="s-ico">{ico}</span>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </Apparition>
            ))}
          </div>
          <div className="s-boutons">
            <Link href="/devenir-prestataire" className="s-btn s-btn-jaune">Devenir prestataire <Fleche taille={18} /></Link>
            <Link href="/pro/connexion?mode=connexion" className="s-btn s-btn-contour-clair">J'ai déjà un compte</Link>
          </div>
        </div>
      </section>

      {/* ================= Zones ================= */}
      <section className="s-section">
        <div className="s-conteneur s-zones">
          <Apparition>
            <div className="s-titre" style={{ marginBottom: 24 }}>
              <span className="s-surtitre">Zones couvertes</span>
              <h2>Partout à Conakry.</h2>
              <p>Les 5 communes de la capitale dès le lancement. Les grandes villes du pays ensuite.</p>
            </div>
            <div className="s-communes">
              {COMMUNES.map((c) => <span key={c.nom} className="s-commune"><Repere taille={18} /> {c.nom}</span>)}
              <span className="s-commune bientot"><Repere taille={18} /> Kindia, Labé, Kankan… bientôt</span>
            </div>
          </Apparition>
          <Apparition className="s-carte-conakry" delai={120}>
            <CarteConakry />
          </Apparition>
        </div>
      </section>

      {/* ================= Questions ================= */}
      <section className="s-section s-fond-blanc" id="questions">
        <div className="s-conteneur s-faq-grille">
          <Apparition className="s-titre">
            <span className="s-surtitre">Questions fréquentes</span>
            <h2>Vous vous demandez…</h2>
            <p>Une autre question ? Notre centre répond 24h/24 au <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a>.</p>
          </Apparition>
          <div className="s-faq">
            {FAQ_CLIENTS.map(([q, r]) => (
              <details key={q}><summary>{q}</summary><p>{r}</p></details>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Appel à l'action ================= */}
      <section className="s-section">
        <div className="s-conteneur">
          <Apparition className="s-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2>Un problème ?<br />On vous envoie le bon pro.</h2>
              <p>Décrivez-le en une minute, ou appelez-nous. Jour et nuit.</p>
            </div>
            <div className="s-boutons">
              <Link href="/app" className="s-btn s-btn-jaune">Trouver un pro <Fleche taille={18} /></Link>
              <a href={lienAppel()} className="s-btn s-btn-contour-clair"><Telephone taille={18} /> {TELEPHONE_YAWILINK}</a>
            </div>
          </Apparition>
        </div>
      </section>
    </>
  );
}

// Carte stylisée de la presqu'île de Conakry (illustration, pas à l'échelle)
function CarteConakry() {
  return (
    <svg viewBox="0 0 560 380" role="img" aria-label="Carte des 5 communes de Conakry couvertes par Yawilink">
      <defs>
        <pattern id="vagues" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12 q6 -5 12 0 t12 0" fill="none" stroke="#CFE3DA" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="560" height="380" rx="20" fill="#EAF4EF" />
      <rect width="560" height="380" rx="20" fill="url(#vagues)" />
      <path d="M36 336 C 70 290 120 262 172 236 C 232 206 284 168 330 132 C 380 96 428 64 476 40 L 548 24 L 552 176 C 506 192 462 218 422 244 C 362 280 302 306 242 326 C 182 344 122 362 60 368 Z"
        fill="#fff" stroke="#00875A" strokeWidth="2.5" strokeLinejoin="round" />
      {[[132, 292, 150, 348], [218, 254, 238, 314], [300, 206, 330, 280], [392, 140, 420, 226]].map(([x1, y1, x2, y2]) => (
        <path key={x1} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#D7E9E0" strokeWidth="2" strokeDasharray="5 6" />
      ))}
      <text x="380" y="345" fontFamily="var(--titre)" fontWeight="700" fontSize="13" fill="#5B6170">Océan Atlantique</text>
      {COMMUNES.map((c) => (
        <g key={c.nom}>
          <circle cx={c.x} cy={c.y} r="16" fill="rgba(0,135,90,.14)" />
          <circle cx={c.x} cy={c.y} r="7" fill="#00875A" stroke="#fff" strokeWidth="2.5" />
          <text x={c.x} y={c.y - 22} textAnchor="middle" fontFamily="var(--titre)" fontWeight="800" fontSize="15" fill="#14171F">{c.nom}</text>
        </g>
      ))}
    </svg>
  );
}
