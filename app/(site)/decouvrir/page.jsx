import Link from 'next/link';
import RechercheRapide from '@/components/RechercheRapide';
import { Bouclier, Bulle, Coche, Etoile, Fleche, Horloge, Repere, Route, IconeMetier } from '@/components/Icones';

const SERVICES = [
  { slug: 'mecanique', nom: 'Mécanique', texte: 'Panne, vidange, freins, diagnostic : un garagiste près de chez vous ou qui se déplace.' },
  { slug: 'electricite', nom: 'Électricité', texte: 'Installation, coupure, prises, tableau, groupe électrogène et panneaux solaires.' },
  { slug: 'plomberie', nom: 'Plomberie', texte: 'Fuite, robinetterie, sanitaires, surpresseur et réservoirs d\'eau.' },
  { slug: 'climatisation', nom: 'Climatisation', texte: 'Pose, recharge de gaz, nettoyage et dépannage de clim et de frigo.' },
];

const COMMUNES = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto'];

const FAQ = [
  ['Dois-je créer un compte pour trouver un prestataire ?', 'Non. Vous choisissez le service, puis vous nous appelez ou vous envoyez votre demande avec une photo. Votre espace client se crée tout seul sur votre téléphone : vous y suivez chaque étape, échangez avec le prestataire et recevez votre facture.'],
  ['Comment les prestataires sont-ils vérifiés ?', 'Chaque prestataire envoie sa pièce d\'identité et des photos de ses travaux. Notre équipe contrôle le dossier avant que le profil soit visible. Les profils qui reçoivent des plaintes sont suspendus.'],
  ['Combien coûte Yawilink pour les clients ?', 'Rien. La recherche et la mise en relation sont gratuites. Le prix de l\'intervention se fixe directement entre vous et le prestataire.'],
  ['Comment fonctionne le suivi en direct ?', 'Quand le prestataire se met en route, vous recevez une notification dans l\'application. Une carte vous montre où il se trouve et à quelle distance il est de vous, jusqu\'à son arrivée.'],
  ['Les avis sont-ils fiables ?', 'Oui. Seul un client dont l\'intervention est terminée reçoit un lien unique pour noter le prestataire. Impossible de laisser un avis sans être passé par Yawilink.'],
  ['Que faire en cas de problème avec un prestataire ?', 'Utilisez le bouton « Signaler un problème » de votre lien d\'avis. Notre équipe vous recontacte et peut suspendre le prestataire.'],
  ['Puis-je payer sur Yawilink ?', 'Pour l\'instant, vous payez le prestataire directement. Le paiement sécurisé par Orange Money et MTN MoMo arrive bientôt.'],
  ['Je suis artisan : comment rejoindre Yawilink ?', 'Créez votre compte dans l\'Espace pro, remplissez votre dossier et placez votre atelier sur la carte. Dès la validation, vous recevez dans votre espace pro les missions des clients de votre zone : trajet, devis, facture et messages se font dans l\'application.'],
];

export default function Accueil() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="pile" style={{ gap: 24 }}>
          <span className="surtitre">Conakry · artisans vérifiés</span>
          <h1>Le bon pro, <em>tout près</em> de chez vous.</h1>
          <p className="sous">Mécaniciens, électriciens, plombiers et frigoristes contrôlés par notre équipe. Appelez-nous ou envoyez une photo : on vous envoie le plus proche, et vous suivez tout dans l'application.</p>
          <RechercheRapide />
          <div className="confiance">
            <span><Bouclier taille={18} /> Identité vérifiée</span>
            <span><Bulle taille={18} /> Suivi et messages dans l'application</span>
            <span><Coche taille={18} /> Sans inscription</span>
          </div>
        </div>

        <div className="visuel" aria-hidden="true">
          <div className="grille-carte" />
          <div className="route" />
          <span className="repere" style={{ top: '22%', left: '18%' }} />
          <span className="repere" style={{ top: '38%', left: '72%' }} />
          <span className="repere" style={{ top: '70%', left: '30%' }} />
          <div className="pile" style={{ position: 'relative', gap: 14, height: '100%', justifyContent: 'flex-end', minHeight: 384 }}>
            <span className="badge" style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}>Exemple d'affichage</span>
            <div className="fiche">
              <div className="avatar" style={{ width: 54, height: 54 }}><IconeMetier slug="mecanique" /></div>
              <div className="pile" style={{ gap: 4 }}>
                <b style={{ fontSize: 16 }}>Garage · Ratoma</b>
                <span className="petit"><span className="note">★</span> Profil vérifié</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--vert)' }}>à 1,2 km de vous</span>
              </div>
            </div>
            <div className="fiche" style={{ marginLeft: 'auto', maxWidth: 280 }}>
              <div className="avatar" style={{ width: 44, height: 44, background: 'var(--jaune-clair)', color: '#6B4E00' }}><Route taille={20} /></div>
              <div className="pile" style={{ gap: 2 }}>
                <b style={{ fontSize: 14 }}>En route vers vous</b>
                <span className="petit">Suivi en direct sur la carte</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Services ---------- */}
      <section className="section" id="services" style={{ paddingTop: 24 }}>
        <div className="section-titre">
          <span className="surtitre">Nos services</span>
          <h2>Les métiers dont vous avez besoin au quotidien</h2>
          <p>On commence par les dépannages les plus demandés à Conakry. D'autres métiers arrivent bientôt.</p>
        </div>
        <div className="cartes-services">
          {SERVICES.map((s) => (
            <Link key={s.slug} href={`/rechercher?metier=${s.slug}`} className="service">
              <span className="ico"><IconeMetier slug={s.slug} taille={26} /></span>
              <h3>{s.nom}</h3>
              <p>{s.texte}</p>
              <span style={{ marginTop: 'auto', color: 'var(--vert)', fontWeight: 600, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>Voir les pros <Fleche taille={16} /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- Comment ça marche ---------- */}
      <section style={{ background: '#fff', borderTop: '1px solid var(--bord)', borderBottom: '1px solid var(--bord)' }} id="comment">
        <div className="section">
          <div className="section-titre">
            <span className="surtitre">Comment ça marche</span>
            <h2>Un pro chez vous en 3 étapes</h2>
          </div>
          <div className="etapes">
            <div className="etape"><span className="num">1</span><h3>Choisissez le service</h3><p>Appelez-nous 24h/24, ou décrivez le problème avec une photo et votre position. On envoie le pro vérifié le plus proche.</p></div>
            <div className="etape"><span className="num">2</span><h3>Suivez son arrivée</h3><p>Notification quand il accepte, carte en direct pendant son trajet, messages avec lui dans l'application.</p></div>
            <div className="etape"><span className="num">3</span><h3>Devis et facture</h3><p>Acceptez son devis dans l'application avant les travaux. À la fin, la facture arrive directement dans votre espace.</p></div>
          </div>
        </div>
      </section>

      {/* ---------- Pourquoi Yawilink ---------- */}
      <section className="section">
        <div className="section-titre">
          <span className="surtitre">Pourquoi Yawilink</span>
          <h2>La confiance du bouche-à-oreille, la rapidité du téléphone</h2>
        </div>
        <div className="atouts">
          <div className="atout"><span className="ico"><Bouclier /></span><div><h3>Des pros vérifiés</h3><p>Pièce d'identité et photos de travaux contrôlées par notre équipe avant toute mise en ligne.</p></div></div>
          <div className="atout"><span className="ico"><Repere /></span><div><h3>Le plus proche d'abord</h3><p>Voyez à quelle distance se trouve chaque prestataire et choisissez celui qui arrivera le plus vite.</p></div></div>
          <div className="atout"><span className="ico"><Etoile /></span><div><h3>Des avis réels</h3><p>Seuls les clients servis peuvent noter, avec un lien unique. Pas de faux avis.</p></div></div>
          <div className="atout"><span className="ico"><Horloge /></span><div><h3>Suivi en direct</h3><p>Fini les « je suis en route » sans fin : vous voyez où est le prestataire sur la carte.</p></div></div>
        </div>
      </section>

      {/* ---------- Devenir prestataire ---------- */}
      <section className="section" id="pro" style={{ paddingTop: 0 }}>
        <div className="bande-pro">
          <div className="pile" style={{ gap: 18 }}>
            <span className="surtitre" style={{ color: 'var(--jaune)' }}>Vous êtes artisan ?</span>
            <h2>Recevez des clients de votre quartier, directement dans votre espace pro</h2>
            <p>Mécanicien, électricien, plombier ou frigoriste : créez votre profil, montrez vos travaux et laissez les clients proches vous trouver.</p>
            <Link href="/pro/connexion" className="btn btn-jaune btn-auto" style={{ alignSelf: 'flex-start' }}>Devenir prestataire <Fleche taille={18} /></Link>
          </div>
          <ul>
            <li><Coche /> Inscription en 5 minutes depuis votre téléphone</li>
            <li><Coche /> Badge « vérifié » qui rassure les clients</li>
            <li><Coche /> Demandes reçues avec la distance du client</li>
            <li><Coche /> Avis clients qui font monter votre note</li>
            <li><Coche /> Inscription gratuite pendant le lancement</li>
          </ul>
        </div>
      </section>

      {/* ---------- Zones ---------- */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-titre">
          <span className="surtitre">Zones couvertes</span>
          <h2>Partout à Conakry</h2>
          <p>Les 5 communes de la capitale dès le lancement. Kindia, Kankan, Labé et les autres villes ensuite.</p>
        </div>
        <div className="communes">
          {COMMUNES.map((c) => <span key={c} className="commune"><Repere taille={18} /> {c}</span>)}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section style={{ background: '#fff', borderTop: '1px solid var(--bord)' }} id="faq">
        <div className="section">
          <div className="section-titre">
            <span className="surtitre">Questions fréquentes</span>
            <h2>Tout ce qu'il faut savoir</h2>
          </div>
          <div className="faq">
            {FAQ.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}
          </div>
        </div>
      </section>

      {/* ---------- Appel final ---------- */}
      <section className="section appel">
        <h2>Une panne ? Le bon pro est peut-être à deux rues de chez vous.</h2>
        <p className="sous">Gratuit, sans inscription, en 2 minutes.</p>
        <Link href="/" className="btn btn-vert btn-auto">Trouver un pro maintenant <Fleche taille={18} /></Link>
      </section>
    </>
  );
}
