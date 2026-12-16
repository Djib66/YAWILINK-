'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Star, LayoutList, Map as MapIco, SlidersHorizontal, Siren } from 'lucide-react';
import { supabase, initiales } from '@/lib/supabase';
import { formaterDistance, positionGardee } from '@/lib/position';
import { CATEGORIES, METIERS } from '@/lib/metiers';
import { presence, prixDepuis } from '@/lib/marketplace';
import Carte from '@/components/Carte';
import Retour from '@/components/Retour';
import IconeMetier from '@/components/IconeMetier';
import { BadgesVerification, Presence, BadgeCertifie } from '@/components/Badges';
import { T, useT } from '@/lib/affichage';

function sansAccents(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

function Marketplace() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const metier = params.get('metier') || '';
  const commune = params.get('commune');
  const [moi, setMoi] = useState(null);
  const [liste, setListe] = useState(null);
  const [texte, setTexte] = useState('');
  const [categorie, setCategorie] = useState('');
  // Recherche ou catégorie venues de la page d'accueil
  useEffect(() => {
    if (params.get('q')) setTexte(params.get('q'));
    if (params.get('categorie')) setCategorie(params.get('categorie'));
  }, [params]);
  const [enLigneSeul, setEnLigneSeul] = useState(false);
  const [vue, setVue] = useState('liste');
  const [choisi, setChoisi] = useState(null); // profil touché sur la carte
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    const lat = params.get('lat'), lng = params.get('lng');
    setMoi(lat && lng ? { lat: Number(lat), lng: Number(lng) } : positionGardee());
  }, [params]);

  useEffect(() => {
    setListe(null); setErreur('');
    (async () => {
      const { data, error } = await supabase.rpc('marketplace', {
        p_metier: metier || null, p_lat: moi?.lat ?? null, p_lng: moi?.lng ?? null,
        p_commune: commune ? Number(commune) : null, p_recherche: null,
      });
      if (!error) { setListe(data || []); return; }
      // Base pas encore mise à jour (0009) : ancienne liste, un métier à la fois
      if (!metier) { setListe([]); setErreur('La marketplace sera disponible dès la mise à jour de la base (fichier supabase/A-EXECUTER-UNE-FOIS.sql).'); return; }
      const r = await supabase.rpc('prestataires_proches', { p_metier: metier, p_lat: moi?.lat ?? 9.59, p_lng: moi?.lng ?? -13.63, p_commune: commune ? Number(commune) : null });
      setListe((r.data || []).map((x) => ({ ...x, metier: METIERS.find((m) => m.slug === metier)?.nom, metier_slug: metier, distance_km: moi ? x.distance_km : null })));
    })();
  }, [metier, commune, moi]);

  const choisirMetier = (slug) => {
    const q = new URLSearchParams(params.toString());
    if (slug) q.set('metier', slug); else q.delete('metier');
    router.replace(`/prestataires${q.toString() ? `?${q}` : ''}`, { scroll: false });
  };

  const affiches = useMemo(() => {
    const q = sansAccents(texte.trim());
    return (liste || []).filter((p) => {
      if (enLigneSeul && !(p.en_ligne && p.disponible !== false)) return false;
      if (categorie && METIERS.find((m) => m.slug === p.metier_slug)?.categorie !== categorie) return false;
      if (q && !sansAccents(`${p.nom} ${p.metier} ${p.communes} ${p.entreprise_nom || ''} ${p.bio || ''}`).includes(q)) return false;
      return true;
    });
  }, [liste, texte, categorie, enLigneSeul]);

  const nomMetier = METIERS.find((m) => m.slug === metier)?.nom;
  const metiersVisibles = categorie ? METIERS.filter((m) => m.categorie === categorie) : METIERS;
  const points = affiches.filter((p) => p.latitude != null).map((p) => ({
    id: p.id, lat: p.latitude, lng: p.longitude, type: 'presta', titre: p.nom, lien: `/p/${p.id}`,
    etiquette: t(p.metier || ''), photo: p.photo_url, enLigne: !p.demo && p.en_ligne && p.disponible !== false, choisi: choisi?.id === p.id,
  }));
  const fiche = choisi && affiches.find((p) => p.id === choisi.id);
  if (moi) points.push({ ...moi, id: 'moi', type: 'moi', titre: t('Vous êtes ici') });

  return (
    <>
      <div className="entete-page">
        <Retour secours="/app" />
        <div className="pile" style={{ gap: 2 }}>
          <h1>{nomMetier ? t('{m} près de vous', { m: t(nomMetier) }) : t('Les prestataires Yawilink')}</h1>
          <span className="sous"><T>Profils vérifiés, avec leurs services, leurs prix et leurs réalisations.</T></span>
        </div>
      </div>

      <label className="ligne" style={{ position: 'relative', gap: 0 }}>
        <Search size={18} style={{ position: 'absolute', left: 14, color: 'var(--gris)' }} aria-hidden />
        <input type="search" placeholder={t("Nom, service, quartier…")} value={texte} onChange={(e) => setTexte(e.target.value)} style={{ paddingLeft: 42 }} aria-label={t("Rechercher un prestataire")} />
      </label>

      <div className="filtres" role="tablist" aria-label="Catégories">
        <button className={`puce ${!categorie ? 'on' : ''}`} onClick={() => { setCategorie(''); }}><T>Tout</T></button>
        {CATEGORIES.map((c) => <button key={c.id} className={`puce ${categorie === c.id ? 'on' : ''}`} onClick={() => { setCategorie(c.id); if (metier && METIERS.find((m) => m.slug === metier)?.categorie !== c.id) choisirMetier(''); }}><T>{c.nom}</T></button>)}
      </div>
      <div className="filtres" aria-label="Métiers">
        <button className={`puce ${!metier ? 'on' : ''}`} onClick={() => choisirMetier('')}><SlidersHorizontal size={15} /> <T>Tous les métiers</T></button>
        {metiersVisibles.map((m) => (
          <button key={m.slug} className={`puce ${metier === m.slug ? 'on' : ''}`} onClick={() => choisirMetier(m.slug)}>
            <IconeMetier slug={m.slug} nu taille={28} /> <T>{m.nom}</T>
          </button>
        ))}
      </div>

      <label className="interrupteur carte" style={{ padding: '12px 16px', flexDirection: 'row' }}>
        <span className="presence on" style={{ fontSize: 15, color: 'var(--encre)' }}><i /> <T>En ligne maintenant seulement</T></span>
        <input type="checkbox" checked={enLigneSeul} onChange={(e) => setEnLigneSeul(e.target.checked)} />
      </label>

      <div className="onglets">
        <button className={`onglet ${vue === 'liste' ? 'on' : ''}`} onClick={() => setVue('liste')}><LayoutList size={16} className="ico-inline" /><T>Liste</T></button>
        <button className={`onglet ${vue === 'carte' ? 'on' : ''}`} onClick={() => setVue('carte')}><MapIco size={16} className="ico-inline" /><T>Carte</T></button>
      </div>

      {erreur && <div className="alerte-demo"><T>{erreur}</T></div>}
      {liste === null && <p className="vide"><T>Chargement…</T></p>}
      {liste && affiches.length === 0 && !erreur && <p className="vide"><T>Aucun prestataire ne correspond. Essayez un autre métier ou appelez Yawilink : on trouve pour vous.</T></p>}

      {vue === 'carte' && affiches.length > 0 && (
        <div className="pile">
          <Carte points={points} hauteur={500} outils regrouper onChoisir={(pt) => setChoisi(pt)} enfants={fiche && (
            <div className="carte-fiche">
              <div className="haut">
                {fiche.photo_url ? <img src={fiche.photo_url} alt="" /> : <span className="ini">{initiales(fiche.nom)}</span>}
                <div className="pile" style={{ gap: 2, minWidth: 0 }}>
                  <b>{fiche.nom}{fiche.certifie && <BadgeCertifie taille={15} />}</b>
                  <span className="petit"><T>{fiche.metier}</T>{moi && fiche.distance_km != null ? ` · ${formaterDistance(fiche.distance_km)}` : ''}{fiche.en_ligne && !fiche.demo ? ` · ${t('en ligne')}` : ''}</span>
                  {prixDepuis(fiche.prix_min) && <span className="petit" style={{ color: 'var(--vert-texte)', fontWeight: 600 }}>{prixDepuis(fiche.prix_min)}</span>}
                </div>
                <button type="button" className="fermer" onClick={() => setChoisi(null)} aria-label={t('Fermer')}>×</button>
              </div>
              <div className="actions">
                <Link href={`/p/${fiche.id}`} className="btn btn-blanc btn-petit"><T>Voir le profil</T></Link>
                <Link href={`/p/${fiche.id}#contacter`} className="btn btn-vert btn-petit"><T>Contacter</T></Link>
              </div>
            </div>
          )} />
          <p className="petit"><T>Touchez un profil pour voir sa fiche. Le point vert indique qu'il est en ligne.</T></p>
        </div>
      )}

      {vue === 'liste' && affiches.map((p) => {
        const pres = presence(p.derniere_activite);
        const apercu = (p.apercu || []).filter(Boolean);
        return (
          <Link key={p.id} href={`/p/${p.id}`} className="carte carte-lien carte-presta">
            {apercu.length > 0 && (
              <div className={`carte-presta-photos ${apercu.length === 1 ? 'une' : ''}`}>
                {apercu.slice(0, 3).map((u, i) => <img key={u} src={u} alt="" loading="lazy" style={apercu.length === 2 && i === 1 ? { gridRow: '1 / 3' } : undefined} />)}
              </div>
            )}
            <div className="carte-presta-corps">
              {p.photo_url ? <img src={p.photo_url} alt="" className="avatar" /> : <div className="avatar">{initiales(p.nom)}</div>}
              <div className="pile" style={{ gap: 5, flex: 1, minWidth: 0 }}>
                <span className="entete" style={{ alignItems: 'flex-start' }}>
                  <b style={{ fontSize: 16 }}>{p.nom}{p.certifie && <BadgeCertifie taille={16} />}</b>
                  {moi && p.distance_km != null && <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--vert)', whiteSpace: 'nowrap' }}>{formaterDistance(p.distance_km)}</span>}
                </span>
                <span className="petit titre-icone" style={{ color: 'var(--encre)', fontWeight: 600 }}><IconeMetier slug={p.metier_slug} nu taille={28} /> <T>{p.metier}</T>{p.type_compte === 'entreprise' ? ` · ${t('Entreprise')}` : ''}</span>
                <span className="ligne" style={{ gap: 10, flexWrap: 'wrap' }}>
                  {p.nb_avis ? <span className="note-etoiles" style={{ fontSize: 13 }}><Star size={14} /> {p.note_moyenne} <span className="petit" style={{ fontWeight: 400 }}>({p.nb_avis})</span></span> : <span className="petit"><T>Nouveau</T></span>}
                  {p.nb_terminees > 0 && <span className="petit">{p.nb_terminees} interventions</span>}
                  {'derniere_activite' in p && !p.demo && <Presence derniere={p.derniere_activite} disponible={p.disponible} info={pres} />}
                </span>
                <BadgesVerification p={p} compact />
                <span className="entete" style={{ marginTop: 2 }}>
                  <span className="petit" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.communes}</span>
                  {prixDepuis(p.prix_min) && <b style={{ fontSize: 13.5, color: 'var(--vert-texte)', whiteSpace: 'nowrap' }}>{prixDepuis(p.prix_min)}</b>}
                </span>
                {p.intervient_urgence && <span className="petit titre-icone" style={{ color: '#B54708' }}><Siren size={14} style={{ color: '#B54708' }} /> <T>Urgences acceptées</T></span>}
              </div>
            </div>
          </Link>
        );
      })}
      <p className="petit" style={{ textAlign: 'center' }}><T>Seuls les prestataires validés par l'équipe Yawilink apparaissent ici.</T></p>
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="vide"><T>Chargement…</T></p>}><Marketplace /></Suspense>;
}
