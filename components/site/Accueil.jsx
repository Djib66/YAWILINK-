'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Star } from 'lucide-react';
import { supabase, initiales } from '@/lib/supabase';
import { CATEGORIES } from '@/lib/metiers';
import { UNITES } from '@/lib/marketplace';
import { BadgeCertifie } from '@/components/Badges';
import { T, useT } from '@/lib/affichage';

const gnf = (n) => `${Math.round(Number(n)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} GNF`;

// Page d'accueil : une recherche, puis les services et les prestataires réels de la base
export default function Accueil() {
  const t = useT();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [profils, setProfils] = useState(null);
  const [services, setServices] = useState([]);

  useEffect(() => {
    (async () => {
      const [m, s] = await Promise.all([
        supabase.rpc('marketplace', { p_metier: null, p_lat: null, p_lng: null, p_commune: null, p_recherche: null }),
        supabase.from('services_prestataire')
          .select('id, titre, prix, unite, duree, prestataire_id, prestataires!inner(id, nom, photo_url, statut, demo)')
          .eq('prestataires.statut', 'valide').order('created_at', { ascending: false }).limit(8),
      ]);
      setProfils(m.data || []);
      setServices((s.data || []).filter((x) => x.prestataires && !x.prestataires.demo));
    })();
  }, []);

  const prix = (s) => {
    if (s.unite === 'devis' || !s.prix) return t('Sur devis');
    if (s.unite === 'a_partir') return t('À partir de {prix}', { prix: gnf(s.prix) });
    return UNITES[s.unite] ? `${gnf(s.prix)}, ${t(UNITES[s.unite])}` : gnf(s.prix);
  };

  const chercher = (e) => {
    e.preventDefault();
    const texte = q.trim();
    router.push(texte ? `/prestataires?q=${encodeURIComponent(texte)}` : '/prestataires');
  };

  const enLigne = (profils || []).filter((p) => p.en_ligne).length;
  const reels = (profils || []).filter((p) => !p.demo);
  const affiches = (reels.length ? reels : profils || []).slice(0, 8);
  const dispo = [...affiches].sort((a, b) => Number(b.en_ligne) - Number(a.en_ligne)).slice(0, 4);

  return (
    <>
      <section className="ac-hero">
        <div className="s-conteneur ac-hero-grille">
          <div>
          <h1 className="ac-titre"><T>Trouvez le professionnel qu'il vous faut, en quelques minutes.</T></h1>
          <p className="ac-sous"><T>Réparation, transport, formation, beauté, livraison et bien d'autres services. Comparez les profils, les tarifs et les avis, puis contactez directement le prestataire de votre choix.</T></p>
          <form className="ac-recherche" role="search" onSubmit={chercher}>
            <Search size={22} aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Quel service recherchez-vous ?')} aria-label={t('Quel service recherchez-vous ?')} />
            <button className="s-btn s-btn-vert"><T>Rechercher</T></button>
          </form>
          <nav className="ac-categories" aria-label={t('Catégories')}>
            {CATEGORIES.map((c) => <Link key={c.id} href={`/prestataires?categorie=${c.id}`} className="ac-categorie"><T>{c.nom}</T></Link>)}
          </nav>
          {profils !== null && profils.length > 0 && (
            <p className="ac-etat">
              <span className={`ac-point ${enLigne ? 'on' : ''}`} aria-hidden />
              {enLigne
                ? t(enLigne > 1 ? '{n} prestataires en ligne en ce moment' : '{n} prestataire en ligne en ce moment', { n: enLigne })
                : t('{n} prestataires vérifiés sur Yawilink', { n: profils.length })}
            </p>
          )}
          </div>
          {dispo.length > 0 && (
            <aside className="ac-dispo" aria-label={t('Disponibles maintenant')}>
              <h2>{t(dispo.every((p) => p.en_ligne) ? 'Disponibles maintenant' : 'Récemment actifs')}</h2>
              {dispo.map((p) => (
                <Link key={p.id} href={`/p/${p.id}`} className="ac-dispo-ligne">
                  <span className="ac-photo ac-photo-petite">
                    {p.photo_url ? <img src={p.photo_url} alt="" /> : <span>{initiales(p.nom)}</span>}
                    {p.en_ligne && <i />}
                  </span>
                  <span className="ac-dispo-txt">
                    <b>{p.nom}{p.certifie && <BadgeCertifie taille={15} />}</b>
                    <small><T>{p.metier}</T></small>
                  </span>
                  {p.prix_min > 0 && <span className="ac-dispo-prix">{t('À partir de {prix}', { prix: gnf(p.prix_min) })}</span>}
                </Link>
              ))}
            </aside>
          )}
        </div>
      </section>

      {services.length > 0 && (
        <section className="s-conteneur ac-bloc">
          <div className="ac-bloc-tete">
            <h2><T>Services proposés</T></h2>
            <p><T>Tarifs indiqués par les prestataires. Le prix définitif est confirmé par un devis.</T></p>
          </div>
          <div className="ac-services">
            {services.map((s) => (
              <Link key={s.id} href={`/p/${s.prestataire_id}`} className="ac-service">
                <b>{s.titre}</b>
                <span className="ac-prix">{prix(s)}</span>
                <span className="ac-qui">
                  {s.prestataires.photo_url ? <img src={s.prestataires.photo_url} alt="" /> : <i>{initiales(s.prestataires.nom)}</i>}
                  {s.prestataires.nom}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="s-conteneur ac-bloc">
        <div className="ac-bloc-tete">
          <h2><T>Prestataires actifs</T></h2>
          <p><T>Classés selon leur activité récente, leur certification et l'avis des clients.</T></p>
        </div>
        {profils === null && <div className="ac-profils">{[0, 1, 2, 3].map((i) => <div key={i} className="ac-profil ac-attente" />)}</div>}
        {profils !== null && affiches.length === 0 && <p className="ac-vide"><T>Les premiers profils sont en cours de vérification.</T></p>}
        {affiches.length > 0 && (
          <div className="ac-profils">
            {affiches.map((p) => (
              <Link key={p.id} href={`/p/${p.id}`} className="ac-profil">
                <span className="ac-photo">
                  {p.photo_url ? <img src={p.photo_url} alt="" /> : <span>{initiales(p.nom)}</span>}
                  {p.en_ligne && <i title={t('En ligne')} />}
                </span>
                <span className="ac-nom">{p.nom}{p.certifie && <BadgeCertifie taille={16} />}</span>
                <span className="ac-metier"><T>{p.metier}</T></span>
                <span className="ac-infos">
                  {p.nb_avis > 0 && <span className="ac-note"><Star size={14} fill="currentColor" /> {Number(p.note_moyenne).toFixed(1).replace('.', ',')} <small>({p.nb_avis})</small></span>}
                  {p.prix_min > 0 && <span>{t('À partir de {prix}', { prix: gnf(p.prix_min) })}</span>}
                  {p.demo && <span className="ac-exemple"><T>Profil exemple</T></span>}
                </span>
              </Link>
            ))}
          </div>
        )}
        <Link href="/prestataires" className="s-btn s-btn-blanc ac-tous"><T>Voir tous les prestataires</T></Link>
      </section>

      <section className="s-conteneur ac-bloc">
        <div className="ac-pro">
          <div>
            <h2><T>Vous proposez un service ?</T></h2>
            <p><T>Artisan, chauffeur, formateur ou indépendant : créez votre profil gratuitement, présentez vos prestations et recevez des demandes de clients.</T></p>
          </div>
          <Link href="/connexion?mode=inscription&type=prestataire" className="s-btn s-btn-jaune"><T>Créer mon profil prestataire</T></Link>
        </div>
      </section>
    </>
  );
}
