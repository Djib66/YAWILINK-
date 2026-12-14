'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase, lienWhatsApp } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { compresserImage } from '@/lib/images';
import { gnf, CATEGORIES_LIGNE, ETAPES, FRISE, indexFrise, totalLignes, lienMissionClient } from '@/lib/mission';
import Carte from '@/components/Carte';
import DevisLecture from '@/components/DevisLecture';

const DIAG_MODIFIABLE = ['acceptee', 'diagnostic_fait', 'devis_refuse'];
const DEVIS_MODIFIABLE = ['diagnostic_fait', 'devis_envoye', 'devis_refuse'];
const MAX_PHOTOS = 3;

export default function Mission() {
  const { id } = useParams();
  const router = useRouter();
  const [m, setM] = useState(null);
  const [erreur, setErreur] = useState('');
  const [photosClient, setPhotosClient] = useState([]);

  async function charger() {
    const { data, error } = await supabase.from('requetes').select('*, devis_lignes(*)').eq('id', id).maybeSingle();
    if (error || !data) { setErreur('Mission introuvable.'); return; }
    data.devis_lignes = (data.devis_lignes || []).sort((a, b) => a.position - b.position);
    setM(data);
    if (data.photos?.length) {
      const { data: s } = await supabase.storage.from('requetes').createSignedUrls(data.photos, 3600);
      setPhotosClient((s || []).map((x) => x.signedUrl).filter(Boolean));
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/pro/connexion');
      else charger();
    });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // En attente du client : on vérifie toutes les 20 s s'il a répondu au devis
  useEffect(() => {
    if (m?.etape !== 'devis_envoye') return undefined;
    const t = setInterval(charger, 20000);
    return () => clearInterval(t);
  }, [m?.etape]); // eslint-disable-line react-hooks/exhaustive-deps

  async function appeler(fn, args) {
    setErreur('');
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErreur(error.message); return null; }
    await charger();
    return data ?? true;
  }

  if (erreur && !m) return <><Link href="/pro" className="retour">←</Link><p className="vide">{erreur}</p></>;
  if (!m) return <p className="vide">Chargement…</p>;

  const metier = trouverMetier(m.metier_slug);
  const etape = ETAPES[m.etape] || { nom: m.statut, classe: '' };
  const client = m.latitude != null ? { lat: m.latitude, lng: m.longitude } : null;
  const ouvrirWhatsApp = (texte) => window.open(lienWhatsApp(m.client_telephone, texte), '_blank');

  return (
    <>
      <div className="ligne">
        <Link href="/pro" className="retour" aria-label="Retour">←</Link>
        <div className="pile" style={{ gap: 4 }}>
          <h1 style={{ fontSize: 22 }}>{metier?.icone} Mission {metier?.nom?.toLowerCase()}</h1>
          <span className={`etat ${etape.classe}`} style={{ alignSelf: 'flex-start' }}>{etape.nom}</span>
        </div>
      </div>

      <Frise etape={m.etape} />
      {erreur && <div className="erreur">{erreur}</div>}

      {/* ---------- Le client ---------- */}
      <section className="carte">
        <h2>Le client</h2>
        <p style={{ fontSize: 15 }}>« {m.description} »</p>
        {photosClient.length > 0 && (
          <div className="grille3">{photosClient.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="Photo du client" className="photo" /></a>)}</div>
        )}
        <span className="petit">👤 {m.client_nom || 'Client'} · {m.client_telephone}</span>
        {m.repere && <span className="petit">📍 {m.repere}</span>}
        {client && m.etape !== 'a_accepter' && (
          <>
            <Carte hauteur={180} points={[{ ...client, type: 'client', titre: 'Client' }]} />
            <a className="btn btn-blanc btn-petit" href={`https://www.google.com/maps/dir/?api=1&destination=${client.lat},${client.lng}`} target="_blank" rel="noreferrer">🧭 Itinéraire jusqu'au client</a>
          </>
        )}
        {m.etape !== 'a_accepter' && (
          <div className="grille2" style={{ gap: 8 }}>
            <a className="btn btn-vert btn-petit" href={lienAppel(m.client_telephone)}>📞 Appeler</a>
            <button className="btn btn-blanc btn-petit" onClick={() => ouvrirWhatsApp('Bonjour, ici votre prestataire Yawilink. J\'ai bien reçu votre demande, j\'arrive.')}>WhatsApp</button>
          </div>
        )}
      </section>

      {/* ---------- 1. Accepter ---------- */}
      {m.etape === 'a_accepter' && (
        <section className="carte">
          <h2>Acceptez-vous cette mission ?</h2>
          <p className="petit">Le numéro et la position exacte du client restent visibles ici. Acceptez seulement si vous pouvez intervenir rapidement.</p>
          <div className="grille2" style={{ gap: 8 }}>
            <button className="btn btn-rouge btn-petit" onClick={async () => {
              const motif = prompt('Pourquoi refusez-vous ? (trop loin, pas disponible…)');
              if (motif === null) return;
              if (await appeler('refuser_mission', { p_id: m.id, p_motif: motif })) router.replace('/pro');
            }}>Refuser</button>
            <button className="btn btn-vert btn-petit" onClick={() => appeler('accepter_mission', { p_id: m.id })}>Accepter</button>
          </div>
        </section>
      )}

      {/* ---------- 2. Diagnostic ---------- */}
      {m.etape && m.etape !== 'a_accepter' && (
        DIAG_MODIFIABLE.includes(m.etape)
          ? <Diagnostic mission={m} onEnregistre={charger} setErreur={setErreur} />
          : <section className="carte"><h2>Diagnostic</h2><p style={{ fontSize: 15 }}>{m.diagnostic}</p></section>
      )}

      {/* ---------- 3. Devis ---------- */}
      {m.diagnostic && ['diagnostic_fait', 'devis_envoye', 'devis_refuse', 'devis_accepte', 'facturee'].includes(m.etape) && (
        DEVIS_MODIFIABLE.includes(m.etape)
          ? <Devis mission={m} onChange={charger} setErreur={setErreur} ouvrirWhatsApp={ouvrirWhatsApp} />
          : <DevisLecture lignes={m.devis_lignes} total={m.montant_total} titre={m.etape === 'facturee' ? 'Détail facturé' : 'Devis accepté par le client'} />
      )}

      {/* ---------- 4. Facture ---------- */}
      {m.etape === 'devis_accepte' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2>✅ Le client a accepté le devis</h2>
          <p className="petit">Faites les travaux. Quand c'est fini, générez la facture : le client la reçoit sur WhatsApp.</p>
          <button className="btn btn-vert" onClick={async () => {
            if (!confirm(`Travaux terminés ? La facture de ${gnf(m.montant_total)} va être générée.`)) return;
            const token = await appeler('terminer_mission', { p_id: m.id });
            if (token) ouvrirWhatsApp(`Travaux terminés. Voici votre facture Yawilink de ${gnf(m.montant_total)} : ${lienMissionClient(token)}`);
          }}>Travaux terminés : générer la facture</button>
        </section>
      )}
      {m.etape === 'facturee' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2>🧾 Facture {m.facture_numero}</h2>
          <p>Total : <b>{gnf(m.montant_total)}</b> · {new Date(m.facture_le).toLocaleDateString('fr-FR')}</p>
          <div className="grille2" style={{ gap: 8 }}>
            <a className="btn btn-blanc btn-petit" href={`/mission/${m.client_token}`} target="_blank" rel="noreferrer">Voir la facture</a>
            <button className="btn btn-blanc btn-petit" onClick={() => ouvrirWhatsApp(`Votre facture Yawilink : ${lienMissionClient(m.client_token)}`)}>Renvoyer au client</button>
          </div>
        </section>
      )}
    </>
  );
}

function Frise({ etape }) {
  const actuel = indexFrise(etape);
  return (
    <ol className="frise">
      {FRISE.map((f, i) => (
        <li key={f.id} className={i < actuel ? 'fait' : i === actuel ? 'actuel' : ''}>
          <span className="frise-rond">{i < actuel ? '✓' : i + 1}</span>
          <span>{f.nom}</span>
        </li>
      ))}
    </ol>
  );
}

function Diagnostic({ mission: m, onEnregistre, setErreur }) {
  const [texte, setTexte] = useState(m.diagnostic || '');
  const [photos, setPhotos] = useState([]); // { chemin, apercu } déjà envoyées ou nouvelles
  const [envoi, setEnvoi] = useState(false);
  const champ = useRef(null);

  // Photos déjà enregistrées
  useEffect(() => {
    if (!m.diagnostic_photos?.length) return;
    supabase.storage.from('requetes').createSignedUrls(m.diagnostic_photos, 3600).then(({ data }) => {
      setPhotos((data || []).filter((x) => x.signedUrl).map((x) => ({ chemin: x.path, apercu: x.signedUrl })));
    });
  }, [m.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function ajouter(e) {
    const fichiers = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/')).slice(0, MAX_PHOTOS - photos.length);
    e.target.value = '';
    setEnvoi(true);
    try {
      for (const [i, f] of fichiers.entries()) {
        const chemin = `${m.id}/diag-${Date.now()}${i}.jpg`;
        const { error } = await supabase.storage.from('requetes').upload(chemin, await compresserImage(f), { contentType: 'image/jpeg' });
        if (error) throw new Error('Envoi de la photo impossible. Vérifiez votre connexion.');
        setPhotos((ps) => [...ps, { chemin, apercu: URL.createObjectURL(f) }]);
      }
    } catch (err) { setErreur(err.message); }
    setEnvoi(false);
  }

  async function enregistrer() {
    setErreur('');
    setEnvoi(true);
    const { error } = await supabase.rpc('enregistrer_diagnostic', { p_id: m.id, p_texte: texte, p_photos: photos.map((p) => p.chemin) });
    setEnvoi(false);
    if (error) setErreur(error.message); else onEnregistre();
  }

  return (
    <section className="carte">
      <h2>Diagnostic</h2>
      <p className="petit">Sur place, décrivez la panne constatée et prenez-la en photo. Le client verra ce diagnostic avec le devis.</p>
      <textarea rows={4} maxLength={2000} placeholder="Ex. : thermostat bloqué fermé, plus de liquide de refroidissement. Durite en bon état." value={texte} onChange={(e) => setTexte(e.target.value)} />
      <div className="grille3">
        {photos.map((p) => (
          <div key={p.chemin} className="vignette">
            <img src={p.apercu} alt="Photo du diagnostic" className="photo" />
            <button type="button" className="vignette-retirer" onClick={() => setPhotos((ps) => ps.filter((x) => x.chemin !== p.chemin))} aria-label="Retirer">×</button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className="ajout-photo" onClick={() => champ.current?.click()} disabled={envoi}>
            <span style={{ fontSize: 26 }}>📷</span><span>Photo de la panne</span>
          </button>
        )}
      </div>
      <input ref={champ} type="file" accept="image/*" capture="environment" hidden onChange={ajouter} />
      <button className="btn btn-noir btn-petit" disabled={envoi || texte.trim().length < 3} onClick={enregistrer}>
        {m.diagnostic ? 'Mettre à jour le diagnostic' : 'Valider le diagnostic'}
      </button>
    </section>
  );
}

function Devis({ mission: m, onChange, setErreur, ouvrirWhatsApp }) {
  const [lignes, setLignes] = useState(() => m.devis_lignes.length
    ? m.devis_lignes.map(({ categorie, libelle, quantite, prix_unitaire }) => ({ categorie, libelle, quantite: Number(quantite), prix_unitaire: Number(prix_unitaire) }))
    : [{ categorie: 'main_oeuvre', libelle: "Main-d'œuvre", quantite: 1, prix_unitaire: '' }]);
  const [envoi, setEnvoi] = useState(false);
  const total = totalLignes(lignes);

  const maj = (i, champ, valeur) => setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, [champ]: valeur } : l)));
  const ajouter = (categorie) => setLignes((ls) => [...ls, { categorie, libelle: categorie === 'deplacement' ? 'Déplacement' : '', quantite: 1, prix_unitaire: '' }]);

  async function sauver(envoyer) {
    setErreur('');
    const propres = lignes.filter((l) => String(l.libelle).trim());
    if (!propres.length) { setErreur('Ajoutez au moins une ligne.'); return; }
    if (propres.some((l) => l.prix_unitaire === '' || Number(l.prix_unitaire) < 0 || !(Number(l.quantite) > 0))) { setErreur('Indiquez une quantité et un prix pour chaque ligne.'); return; }
    if (envoyer && !confirm(`Envoyer ce devis de ${gnf(total)} au client ?`)) return;
    setEnvoi(true);
    const { data: token, error } = await supabase.rpc('enregistrer_devis', {
      p_id: m.id,
      p_envoyer: envoyer,
      p_lignes: propres.map((l) => ({ categorie: l.categorie, libelle: String(l.libelle).trim(), quantite: Number(l.quantite), prix_unitaire: Math.round(Number(l.prix_unitaire)) })),
    });
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    if (envoyer) ouvrirWhatsApp(`Bonjour, voici le diagnostic et le devis pour votre ${trouverMetier(m.metier_slug)?.nom?.toLowerCase() || 'intervention'} (${gnf(total)}). Acceptez-le ici : ${lienMissionClient(token)}`);
    onChange();
  }

  return (
    <section className="carte">
      <div className="entete"><h2>Devis</h2><span className="petit">Montants en GNF</span></div>
      {m.etape === 'devis_refuse' && <div className="erreur">Le client a refusé le devis. Modifiez-le puis renvoyez-le, ou appelez-le pour en parler.</div>}
      {m.etape === 'devis_envoye' && <div className="info">Devis envoyé le {new Date(m.devis_envoye_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}. En attente de la réponse du client… (vous pouvez encore le modifier)</div>}

      {lignes.map((l, i) => (
        <div key={i} className="ligne-devis">
          <div className="ligne" style={{ gap: 8 }}>
            <select value={l.categorie} onChange={(e) => maj(i, 'categorie', e.target.value)} aria-label="Type" style={{ width: 'auto', flex: 'none', height: 44 }}>
              {Object.entries(CATEGORIES_LIGNE).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
            <button type="button" className="retirer-ligne" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} aria-label="Supprimer la ligne">🗑</button>
          </div>
          <input type="text" placeholder="Ex. : Thermostat, Vidange, Câble 2,5 mm²…" value={l.libelle} maxLength={200} onChange={(e) => maj(i, 'libelle', e.target.value)} />
          <div className="ligne" style={{ gap: 8 }}>
            <input type="number" inputMode="decimal" min="0" step="any" value={l.quantite} onChange={(e) => maj(i, 'quantite', e.target.value)} aria-label="Quantité" style={{ width: 80, flex: 'none' }} />
            <span className="petit">×</span>
            <input type="number" inputMode="numeric" min="0" step="500" placeholder="Prix unitaire" value={l.prix_unitaire} onChange={(e) => maj(i, 'prix_unitaire', e.target.value)} aria-label="Prix unitaire en GNF" />
          </div>
          <span className="petit" style={{ textAlign: 'right' }}>= {gnf((Number(l.quantite) || 0) * (Number(l.prix_unitaire) || 0))}</span>
        </div>
      ))}

      <div className="puces">
        <button type="button" className="puce" onClick={() => ajouter('piece')}>+ Pièce</button>
        <button type="button" className="puce" onClick={() => ajouter('main_oeuvre')}>+ Main-d'œuvre</button>
        <button type="button" className="puce" onClick={() => ajouter('deplacement')}>+ Déplacement</button>
        <button type="button" className="puce" onClick={() => ajouter('autre')}>+ Autre</button>
      </div>

      <div className="total-devis"><span>Total</span><b>{gnf(total)}</b></div>

      <div className="grille2" style={{ gap: 8 }}>
        <button className="btn btn-blanc btn-petit" disabled={envoi} onClick={() => sauver(false)}>Enregistrer</button>
        <button className="btn btn-vert btn-petit" disabled={envoi} onClick={() => sauver(true)}>{m.etape === 'diagnostic_fait' ? 'Envoyer au client' : 'Renvoyer au client'}</button>
      </div>
    </section>
  );
}
