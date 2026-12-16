import Link from 'next/link';
import { METIERS } from '@/lib/metiers';
import { TELEPHONE_YAWILINK, lienAppel } from '@/lib/config';
import { COMMUNES, FAQ_CLIENTS } from '@/lib/site';
import { Bouclier, Bulle, Coche, Etoile, Fleche, Horloge, Repere, Route, Telephone } from '@/components/Icones';
import { Camera, Document, Portefeuille, Personnes, Cadenas, Casque, Croissance, Voiture, Maison, Coeur } from '@/components/site/Icones';
import { EcranSuivi, EcranDevis, EcranFacture } from '@/components/site/Maquettes';
import Apparition from '@/components/site/Apparition';
import RechercheMetier from '@/components/site/RechercheMetier';
import { traduire } from '@/lib/traductions';
import { lireLangue } from '@/lib/langueServeur';
import { T } from '@/lib/affichage';

export const metadata = {
  title: 'Yawilink — La solution à votre problème, tout près de vous. Conakry, 24h/24',
  description: "Voiture en panne, fuite d'eau, plus de courant, clim, soudure, coiffure, ménage, cuisinier… Appelez Yawilink : on vous envoie l'artisan vérifié le plus proche. Suivi du début à la fin, facture dans l'application.",
};

// Les problèmes de tous les jours que Yawilink règle (affichés tout en haut)
const PROBLEMES = [
  ['🚗', 'Voiture en panne en route', 'mecanique', 'pb_voiture'],
  ['🚰', "Fuite ou plus d'eau", 'plomberie', 'pb_eau'],
  ['⚡', 'Plus de courant', 'electricite', 'pb_courant'],
  ['❄️', 'Clim ou frigo en panne', 'climatisation', 'pb_clim'],
  ['🔥', 'Portail à souder', 'soudure', 'pb_soudure'],
  ['🪚', 'Porte, lit, meuble', 'menuiserie', 'pb_menuiserie'],
  ['💈', 'Coiffure à domicile', 'coiffure', 'pb_coiffure'],
  ['🧹', 'Femme de ménage', 'menage', 'pb_menage'],
  ['🍲', 'Cuisinier pour une fête', 'cuisine', 'pb_cuisine'],
  ['📷', 'Photographe pour une cérémonie', 'photographe', 'pb_photo'],
];

// Où que vous soyez : sur la route, à la maison, pour vous et votre famille
const SITUATIONS = [
  {
    ico: <Voiture key="i" taille={28} />,
    cle: 'sit_route',
    titre: 'Sur la route',
    texte: 'Vous êtes en déplacement et la voiture tombe en panne ? Restez où vous êtes : on vous envoie le mécanicien ou la dépanneuse le plus proche.',
    metiers: ['mecanique', 'vulcanisation', 'electricite-auto', 'remorquage'],
  },
  {
    ico: <Maison key="i" taille={28} />,
    cle: 'sit_maison',
    titre: 'À la maison ou au bureau',
    texte: "Plus d'eau, plus de courant, la clim qui chauffe, le portail cassé, la porte qui ne ferme plus : un artisan vérifié arrive vite.",
    metiers: ['plomberie', 'electricite', 'climatisation', 'soudure', 'menuiserie', 'groupe-electrogene'],
  },
  {
    ico: <Coeur key="i" taille={28} />,
    cle: 'sit_famille',
    titre: 'Pour vous et votre famille',
    texte: "Coiffure, tresses, couture, ménage, un cuisinier pour le baptême, un photographe pour le mariage ou une cérémonie officielle : on s'occupe de vous, chez vous.",
    metiers: ['coiffure', 'tresses', 'couture', 'menage', 'cuisine', 'photographe'],
  },
];

export default async function Accueil() {
  const langue = await lireLangue();
  const t = (cle) => <T>{traduire(cle, langue)}</T>;
  return (
    <>
      {/* ================= Hero ================= */}
      <section className="s-hero">
        <div className="s-conteneur s-hero-grille">
          <div>
            <span className="s-badge-lancement"><b>{t('badge_nouveau')}</b> {t('badge_lancement')}</span>
            <h1>{t('titre_debut')} <span className="s-vert">{t('titre_vert')}</span> {t('titre_fin')}</h1>
            <p className="s-hero-texte">
              {t('hero_texte')}
            </p>
            <ul className="s-problemes" aria-label="Exemples de problèmes réglés par Yawilink">
              {PROBLEMES.map(([, , slug, cle]) => (
                <li key={slug}><Link href={`/service/${slug}`}>{t(cle)}</Link></li>
              ))}
            </ul>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-vert s-btn-grand"><Telephone taille={20} /> {t('appeler_maintenant')}</a>
              <Link href="/app" className="s-btn s-btn-blanc">{t('demande_en_ligne')} <Fleche taille={18} /></Link>
            </div>
            <p className="s-hero-note">{t('hero_note')}</p>
            <div className="s-garanties">
              <span><Bouclier taille={18} /> {t('garantie_verifies')}</span>
              <span><Coche taille={18} /> {t('garantie_inscription')}</span>
              <span><Horloge taille={18} /> {t('garantie_horaires')}</span>
            </div>
          </div>
          <div className="s-hero-visuel">
            <div className="s-hero-halo" />
            <EcranSuivi />
            <div className="s-flottant s-flottant-1">
              <span className="s-ico-rond"><Bouclier taille={20} /></span>
              <div><b><T>Identité vérifiée</T></b><span><T>Dossier contrôlé par Yawilink</T></span></div>
            </div>
            <div className="s-flottant s-flottant-2 jaune">
              <span className="s-ico-rond"><Document taille={20} /></span>
              <div><b><T>Prix proposé sur place</T></b><span><T>Vous confirmez dans l'application</T></span></div>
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
            <span className="s-surtitre">{t('situations_surtitre')}</span>
            <h2>{t('situations_titre')}</h2>
            <p>{t('situations_texte')}</p>
          </Apparition>
          <div className="s-situations">
            {SITUATIONS.map((sit, i) => (
              <Apparition key={sit.titre} className="s-situation" delai={i * 90}>
                <span className="s-ico">{sit.ico}</span>
                <h3>{t(`${sit.cle}_titre`)}</h3>
                <p>{t(`${sit.cle}_texte`)}</p>
                <div className="s-situation-metiers">
                  {sit.metiers.map((slug) => {
                    const m = METIERS.find((x) => x.slug === slug);
                    return <Link key={slug} href={`/service/${slug}`}><T>{m.nom}</T></Link>;
                  })}
                </div>
                <a href={lienAppel()} className="s-situation-appel"><Telephone taille={16} /> {t('appeler_probleme')}</a>
              </Apparition>
            ))}
          </div>
          <p className="s-glisser"><T>Faites glisser pour voir la suite →</T></p>
        </div>
      </section>

      {/* ================= Bandeau d'appel ================= */}
      <section className="s-conteneur">
        <Apparition className="s-bande-appel">
          <span className="s-bande-ico"><Telephone taille={30} /></span>
          <div className="s-bande-texte">
            <h2>{t('bandeau_titre')}</h2>
            <p>{t('bandeau_texte')}</p>
          </div>
          <a href={lienAppel()} className="s-btn s-btn-jaune s-btn-grand"><Telephone taille={20} /> {TELEPHONE_YAWILINK}</a>
        </Apparition>
      </section>

      {/* ================= Comment ça marche ================= */}
      <section className="s-section s-fond-blanc" id="comment">
        <div className="s-conteneur">
          <Apparition className="s-titre centre">
            <span className="s-surtitre"><T>Comment ça marche</T></span>
            <h2><T>Les artisans les plus proches de vous, en 3 étapes</T></h2>
            <p><T>Un compte en une minute, puis vous nous expliquez votre besoin : on s'occupe du reste.</T></p>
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
                <h3><T>{titre}</T></h3>
                <p><T>{texte}</T></p>
              </Apparition>
            ))}
          </div>
          <p className="s-glisser"><T>Faites glisser pour voir la suite →</T></p>
        </div>
      </section>

      {/* ================= Tout dans l'application ================= */}
      <section className="s-section">
        <div className="s-conteneur s-split">
          <Apparition>
            <div className="s-titre" style={{ marginBottom: 24 }}>
              <span className="s-surtitre"><T>L'application</T></span>
              <h2><T>Tout se passe dans l'application. Du début à la fin.</T></h2>
              <p><T>Plus besoin de relancer au téléphone ou de chercher un papier : chaque étape s'affiche en direct sur votre écran.</T></p>
            </div>
            <div className="s-liste-fonctions">
              <div className="s-fonction"><span className="s-ico"><Route /></span><div><h3><T>Suivi en direct</T></h3><p><T>Le prestataire a bougé, il arrive, il est là : vous le voyez sur la carte et vous confirmez son arrivée.</T></p></div></div>
              <div className="s-fonction"><span className="s-ico"><Document /></span><div><h3><T>Le prix avant les travaux</T></h3><p><T>Après le diagnostic, le prix détaillé (pièces, main-d'œuvre, déplacement) s'affiche. Rien ne commence sans votre accord.</T></p></div></div>
              <div className="s-fonction"><span className="s-ico"><Bulle /></span><div><h3><T>Messagerie</T></h3><p><T>Échangez avec le prestataire et notre équipe sans donner votre numéro à tout le monde.</T></p></div></div>
              <div className="s-fonction"><span className="s-ico"><Portefeuille /></span><div><h3><T>Vous payez à la fin</T></h3><p><T>Le travail est fini, vous payez. La facture numérotée arrive dans l'application, avec les frais Yawilink affichés à part. Mobile Money bientôt.</T></p></div></div>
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
            <span className="s-surtitre"><T>Confiance et sécurité</T></span>
            <h2><T>On ne fait pas entrer n'importe qui chez vous.</T></h2>
            <p><T>La confiance du bouche-à-oreille, avec en plus des contrôles, un suivi et une équipe qui répond jour et nuit.</T></p>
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
                <h3><T>{titre}</T></h3>
                <p><T>{texte}</T></p>
              </Apparition>
            ))}
          </div>
          <p className="s-glisser"><T>Faites glisser pour voir la suite →</T></p>
        </div>
      </section>

      {/* ================= Prestataires ================= */}
      <section className="s-section s-pro" id="pro">
        <div className="s-conteneur">
          <Apparition className="s-titre">
            <span className="s-surtitre"><T>Vous êtes artisan ?</T></span>
            <h2><T>Plus de clients, moins de temps perdu.</T></h2>
            <p><T>Rejoignez Yawilink : recevez des missions près de chez vous, faites vos devis et vos factures depuis votre téléphone, et construisez votre réputation.</T></p>
          </Apparition>
          <div className="s-avantages">
            {[
              [<Personnes key="i" taille={28} />, 'Des clients près de vous', 'Nous vous envoyons les demandes de votre zone, avec la description, les photos et la position du client.'],
              [<Document key="i" taille={28} />, 'Devis et factures pros', 'Créez un devis propre en une minute. La facture se génère toute seule à la fin des travaux.'],
              [<Croissance key="i" taille={28} />, 'Une réputation qui grandit', 'Badge « vérifié », note des clients et historique de vos interventions : vos clients vous font confiance.'],
            ].map(([ico, titre, texte], i) => (
              <Apparition key={titre} className="s-avantage" delai={i * 80}>
                <span className="s-ico">{ico}</span>
                <h3><T>{titre}</T></h3>
                <p><T>{texte}</T></p>
              </Apparition>
            ))}
          </div>
          <p className="s-glisser"><T>Faites glisser pour voir la suite →</T></p>
          <div className="s-boutons">
            <Link href="/devenir-prestataire" className="s-btn s-btn-jaune"><T>Devenir prestataire</T> <Fleche taille={18} /></Link>
            <Link href="/connexion" className="s-btn s-btn-contour-clair"><T>J'ai déjà un compte</T></Link>
          </div>
        </div>
      </section>

      {/* ================= Zones ================= */}
      <section className="s-section">
        <div className="s-conteneur s-zones">
          <Apparition>
            <div className="s-titre" style={{ marginBottom: 24 }}>
              <span className="s-surtitre"><T>Zones couvertes</T></span>
              <h2><T>Partout à Conakry.</T></h2>
              <p><T>Les 5 communes de la capitale dès le lancement. Les grandes villes du pays ensuite.</T></p>
            </div>
            <div className="s-communes">
              {COMMUNES.map((c) => <span key={c.nom} className="s-commune"><Repere taille={18} /> {c.nom}</span>)}
              <span className="s-commune bientot"><Repere taille={18} /> <T>Kindia, Labé, Kankan… bientôt</T></span>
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
            <span className="s-surtitre"><T>Questions fréquentes</T></span>
            <h2><T>Vous vous demandez…</T></h2>
            <p><T>Une autre question ? Notre centre répond 24h/24 au</T> <a href={lienAppel()}>{TELEPHONE_YAWILINK}</a>.</p>
          </Apparition>
          <div className="s-faq">
            {FAQ_CLIENTS.slice(0, 4).map(([q, r]) => (
              <details key={q}><summary><T>{q}</T></summary><p><T>{r}</T></p></details>
            ))}
            <Link href="/comment-ca-marche#questions" className="s-ruban-tous" style={{ marginTop: 12 }}><T>Toutes les questions</T> <Fleche taille={16} /></Link>
          </div>
        </div>
      </section>

      {/* ================= Appel à l'action ================= */}
      <section className="s-section">
        <div className="s-conteneur">
          <Apparition className="s-cta">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <h2>{t('fin_titre_1')}<br />{t('fin_titre_2')}</h2>
              <p>{t('fin_texte')}</p>
            </div>
            <div className="s-boutons">
              <a href={lienAppel()} className="s-btn s-btn-jaune s-btn-grand"><Telephone taille={20} /> <T>Appeler</T> {TELEPHONE_YAWILINK}</a>
              <Link href="/app" className="s-btn s-btn-contour-clair">{t('demande_en_ligne')} <Fleche taille={18} /></Link>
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
