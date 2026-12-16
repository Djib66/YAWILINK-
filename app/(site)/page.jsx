import Link from 'next/link';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { DESCRIPTIONS_CATEGORIES, COMMUNES, FAQ_CLIENTS } from '@/lib/site';
import { Bouclier, Bulle, Coche, Etoile, Fleche, Horloge, Repere, Route, Telephone } from '@/components/Icones';
import { IconeCategorie, Camera, Document, Portefeuille, Personnes, Cadenas, Casque, Croissance, Voiture, Maison, Coeur } from '@/components/site/Icones';
import { EcranSuivi, EcranDevis, EcranFacture } from '@/components/site/Maquettes';
import Apparition from '@/components/site/Apparition';
import RechercheMetier from '@/components/site/RechercheMetier';

export const metadata = {
  title: 'Yawilink — La solution à votre problème, tout près de vous. Conakry, 24h/24',
  description: "Voiture en panne, fuite d'eau, plus de courant, clim, soudure, coiffure, ménage, cuisinier… Appelez Yawilink : on vous envoie l'artisan vérifié le plus proche. Suivi du début à la fin, facture dans l'application.",
};

const POPULAIRES = ['mecanique', 'electricite', 'plomberie', 'climatisation', 'vulcanisation', 'groupe-electrogene', 'soudure', 'menuiserie', 'coiffure', 'menage', 'cuisine', 'photographe'];

// Les problèmes de tous les jours que Yawilink règle (affichés tout en haut)
const PROBLEMES = [
  ['🚗', 'Voiture en panne en route', 'mecanique'],
  ['🚰', "Fuite ou plus d'eau", 'plomberie'],
  ['⚡', 'Plus de courant', 'electricite'],
  ['❄️', 'Clim ou frigo en panne', 'climatisation'],
  ['🔥', 'Portail à souder', 'soudure'],
  ['🪚', 'Porte, lit, meuble', 'menuiserie'],
  ['💈', 'Coiffure à domicile', 'coiffure'],
  ['🧹', 'Femme de ménage', 'menage'],
  ['🍲', 'Cuisinier pour une fête', 'cuisine'],
  ['📷', 'Photographe pour une cérémonie', 'photographe'],
];

// Les demandes qu'on reçoit le plus souvent (cartes « près de chez vous »)
const FREQUENTES = [
  ['🛞', 'Pneu crevé sur la route', 'Le vulcanisateur vient à vous, même au bord de la route.', 'vulcanisation'],
  ['🔋', 'Batterie à plat', 'La voiture ne démarre plus ? On vous envoie un électricien auto.', 'electricite-auto'],
  ['🚰', "Fuite d'eau, WC bouché", 'Un plombier vérifié arrive avant que ça empire.', 'plomberie'],
  ['⚡', 'Coupure de courant', 'Prise qui chauffe, disjoncteur qui saute : un électricien arrive.', 'electricite'],
  ['❄️', 'Clim qui ne refroidit plus', 'Recharge de gaz, nettoyage, panne : le frigoriste s\'en occupe.', 'climatisation'],
  ['🔌', 'Groupe qui ne démarre pas', 'Entretien ou panne de groupe électrogène, chez vous ou au bureau.', 'groupe-electrogene'],
  ['🔥', 'Portail ou grille à souder', 'Le soudeur répare ou fabrique sur place.', 'soudure'],
  ['🧹', 'Grand ménage avant une fête', 'Une équipe de ménage vérifiée pour une maison propre.', 'menage'],
];

// Conseils selon la saison et les moments de la vie (rubrique « prenez soin de… »)
const CONSEILS = [
  { couleur: 'bleu', emoji: '🌧️', titre: 'Avant la saison des pluies', texte: 'Faites vérifier la toiture, les murs fissurés et videz la fosse avant les grosses pluies.', metiers: ['maconnerie', 'vidange-fosse', 'plomberie'] },
  { couleur: 'jaune', emoji: '☀️', titre: 'Pendant la chaleur', texte: 'Une clim bien entretenue refroidit mieux et consomme moins. Pensez aussi au frigo.', metiers: ['climatisation', 'electromenager'] },
  { couleur: 'vert', emoji: '🚗', titre: 'Avant un long voyage', texte: 'Freins, pneus, batterie, huile : un contrôle rapide évite la panne loin de chez vous.', metiers: ['mecanique', 'vulcanisation', 'electricite-auto'] },
  { couleur: 'rouge', emoji: '🎉', titre: 'Avant une cérémonie', texte: 'Mariage, baptême, cérémonie officielle : coiffure, traiteur et photographe au même endroit.', metiers: ['tresses', 'cuisine', 'photographe'] },
];

// Où que vous soyez : sur la route, à la maison, pour vous et votre famille
const SITUATIONS = [
  {
    ico: <Voiture key="i" taille={28} />,
    titre: 'Sur la route',
    texte: 'Vous êtes en déplacement et la voiture tombe en panne ? Restez où vous êtes : on vous envoie le mécanicien ou la dépanneuse le plus proche.',
    metiers: ['mecanique', 'vulcanisation', 'electricite-auto', 'remorquage'],
  },
  {
    ico: <Maison key="i" taille={28} />,
    titre: 'À la maison ou au bureau',
    texte: "Plus d'eau, plus de courant, la clim qui chauffe, le portail cassé, la porte qui ne ferme plus : un artisan vérifié arrive vite.",
    metiers: ['plomberie', 'electricite', 'climatisation', 'soudure', 'menuiserie', 'groupe-electrogene'],
  },
  {
    ico: <Coeur key="i" taille={28} />,
    titre: 'Pour vous et votre famille',
    texte: "Coiffure, tresses, couture, ménage, un cuisinier pour le baptême, un photographe pour le mariage ou une cérémonie officielle : on s'occupe de vous, chez vous.",
    metiers: ['coiffure', 'tresses', 'couture', 'menage', 'cuisine', 'photographe'],
  },
];

export default function Accueil() {
  return (
    <>
      {/* ================= Hero ================= */}
      <section className="s-hero">
        <div className="s-conteneur s-hero-grille">
          <div>
            <span className="s-badge-lancement"><b>Nouveau</b> Lancement à Conakry</span>
            <h1>La solution à votre problème, <span className="s-vert">tout près</span> de vous.</h1>
            <p className="s-hero-texte">
              En route, à la maison ou pour votre famille : un seul appel, et Yawilink vous envoie l'artisan vérifié le plus proche.
              Vous suivez la mission du début jusqu'à la fin et vous recevez la facture dans l'application.
            </p>
            <ul className="s-problemes" aria-label="Exemples de problèmes réglés par Yawilink">
              {PROBLEMES.map(([ico, nom, slug]) => (
                <li key={slug}><Link href={`/service/${slug}`}><span aria-hidden="true">{ico}</span> {nom}</Link></li>
              ))}
            </ul>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-vert s-btn-grand"><Telephone taille={20} /> Appeler maintenant, 24h/24</a>
              <Link href="/app" className="s-btn s-btn-blanc">Faire une demande en ligne <Fleche taille={18} /></Link>
            </div>
            <p className="s-hero-note">Le plus simple, c'est d'appeler : expliquez votre problème, notre équipe s'occupe du reste.</p>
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
              <div><b>Prix proposé sur place</b><span>Vous confirmez dans l'application</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= Recherche + métiers ================= */}
      <section className="s-conteneur s-recherche-section">
        <Apparition>
          <RechercheMetier />
        </Apparition>
      </section>

      {/* ================= Situations ================= */}
      <section className="s-section s-section-serree">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre">Où que vous soyez</span>
            <h2>Un problème ? Il y a une solution, et elle est tout près.</h2>
            <p>Sur la route, chez vous ou pour un événement en famille : dites-nous ce qui se passe, on trouve la bonne personne.</p>
          </Apparition>
          <div className="s-situations">
            {SITUATIONS.map((sit, i) => (
              <Apparition key={sit.titre} className="s-situation" delai={i * 90}>
                <span className="s-ico">{sit.ico}</span>
                <h3>{sit.titre}</h3>
                <p>{sit.texte}</p>
                <div className="s-situation-metiers">
                  {sit.metiers.map((slug) => {
                    const m = METIERS.find((x) => x.slug === slug);
                    return <Link key={slug} href={`/service/${slug}`}>{m.icone} {m.nom}</Link>;
                  })}
                </div>
                <a href={lienAppel()} className="s-situation-appel"><Telephone taille={16} /> Appeler pour ce problème</a>
              </Apparition>
            ))}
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

      {/* ================= Bandeau d'appel ================= */}
      <section className="s-conteneur">
        <Apparition className="s-bande-appel">
          <span className="s-bande-ico"><Telephone taille={30} /></span>
          <div className="s-bande-texte">
            <h2>Le plus rapide : appelez-nous.</h2>
            <p>Pas besoin de compte ni d'application. Un conseiller vous répond jour et nuit, comprend votre problème et vous envoie l'artisan le plus proche.</p>
          </div>
          <a href={lienAppel()} className="s-btn s-btn-jaune s-btn-grand"><Telephone taille={20} /> {TELEPHONE_YAWILINK}</a>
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

      {/* ================= Demandes fréquentes ================= */}
      <section className="s-section s-section-serree">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Près de chez vous</span>
            <h2>Les demandes les plus fréquentes à Conakry</h2>
            <p>Les problèmes qu'on règle tous les jours. Touchez une carte pour voir le métier, ou appelez-nous directement.</p>
          </Apparition>
          <div className="s-frequentes">
            {FREQUENTES.map(([emoji, titre, texte, slug], i) => (
              <Apparition key={slug} delai={(i % 4) * 70}>
                <Link href={`/service/${slug}`} className="s-frequente">
                  <span className="s-frequente-emoji" aria-hidden="true">{emoji}</span>
                  <h3>{titre}</h3>
                  <p>{texte}</p>
                  <span className="s-frequente-lien">{METIERS.find((m) => m.slug === slug).nom} <Fleche taille={16} /></span>
                </Link>
              </Apparition>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Comment ça marche ================= */}
      <section className="s-section s-fond-blanc" id="comment">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre">Comment ça marche</span>
            <h2>Les artisans les plus proches de vous, en 3 étapes</h2>
            <p>Pas de compte à créer, pas de numéro à chercher : vous nous expliquez votre problème, on s'occupe du reste.</p>
          </Apparition>
          <div className="s-etapes">
            {[
              [<Camera key="i" taille={24} />, 'Appelez-nous', 'Appelez notre centre 24h/24 et expliquez votre problème. Vous pouvez aussi le décrire dans l\'application avec une photo : votre position est ajoutée toute seule.'],
              [<Route key="i" taille={24} />, 'L\'artisan le plus proche arrive', 'Nous envoyons l\'artisan vérifié le plus proche de vous : à la maison, au travail ou au bord de la route. Vous le suivez sur la carte.'],
              [<Document key="i" taille={24} />, 'Prix, travaux, paiement', 'Il trouve la panne et vous propose un prix. Vous confirmez dans l\'application, il fait le travail, vous payez à la fin. La facture arrive dans l\'application.'],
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
              <div className="s-fonction"><span className="s-ico"><Document /></span><div><h3>Le prix avant les travaux</h3><p>Après le diagnostic, le prix détaillé (pièces, main-d'œuvre, déplacement) s'affiche. Rien ne commence sans votre accord.</p></div></div>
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

      {/* ================= Conseils ================= */}
      <section className="s-section s-section-serree">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre">Bon à savoir</span>
            <h2>Prenez soin de votre maison, de votre voiture et de vos fêtes.</h2>
            <p>Un peu d'entretien au bon moment évite les grosses pannes. Nos conseils, saison après saison.</p>
          </Apparition>
          <div className="s-conseils">
            {CONSEILS.map((c, i) => (
              <Apparition key={c.titre} className={`s-conseil ${c.couleur}`} delai={i * 80}>
                <span className="s-conseil-emoji" aria-hidden="true">{c.emoji}</span>
                <h3>{c.titre}</h3>
                <p>{c.texte}</p>
                <div className="s-situation-metiers">
                  {c.metiers.map((slug) => {
                    const m = METIERS.find((x) => x.slug === slug);
                    return <Link key={slug} href={`/service/${slug}`}>{m.icone} {m.nom}</Link>;
                  })}
                </div>
              </Apparition>
            ))}
          </div>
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
              <span className="s-surtitre" style={{ color: 'var(--jaune)' }}>Prix clairs</span>
              <h2>Le prix est fixé avec vous, sur place. Vous payez à la fin.</h2>
              <p>L'artisan regarde la panne et vous dit ce qu'il faut réparer et combien ça coûte. Yawilink vérifie le prix, vous confirmez dans l'application, le travail est fait, puis vous payez.</p>
              <div className="s-moyens">
                <span className="s-moyen">Orange Money<small>bientôt</small></span>
                <span className="s-moyen">MTN MoMo<small>bientôt</small></span>
                <span className="s-moyen">Espèces</span>
              </div>
            </div>
            <ul>
              <li><Coche /> Appel et demande gratuits</li>
              <li><Coche /> Diagnostic sur place, puis prix détaillé en francs guinéens</li>
              <li><Coche /> Frais de service Yawilink affichés à part, jamais cachés</li>
              <li><Coche /> Aucun travail sans votre accord</li>
              <li><Coche /> Paiement à la fin, facture dans votre application</li>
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
              <h2>Un problème ?<br />On vous envoie la solution.</h2>
              <p>Appelez-nous, jour et nuit. Ou décrivez-le en une minute dans l'application.</p>
            </div>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-jaune s-btn-grand"><Telephone taille={20} /> Appeler {TELEPHONE_YAWILINK}</a>
              <Link href="/app" className="s-btn s-btn-contour-clair">Faire une demande en ligne <Fleche taille={18} /></Link>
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
