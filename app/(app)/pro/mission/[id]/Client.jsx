'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel } from '@/lib/config';
import { compresserImage } from '@/lib/images';
import { gnf, CATEGORIES_LIGNE, ETAPES, FRISE, BULLES, indexFrise, totalLignes } from '@/lib/mission';
import { demanderPosition, distanceKm } from '@/lib/position';
import Chat from '@/components/Chat';
import Carte from '@/components/Carte';
import SuiviDirect, { SaisieCode } from '@/components/SuiviDirect';
import DevisLecture from '@/components/DevisLecture';
import SuiviEtapes from '@/components/SuiviEtapes';
import Papillon from '@/components/Papillon';
import Retour from '@/components/Retour';
import { Camera, Car, Check, CircleCheck, Hammer, MapPin, Navigation, Phone, Receipt, Trash2, UserRound, X } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';

const DIAG_MODIFIABLE = ['arrive', 'diagnostic_fait', 'devis_refuse'];
const DEVIS_MODIFIABLE = ['diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_refuse'];
const MAX_PHOTOS = 3;

export default function Mission() {
  const id = useParametre('id');
  const router = useRouter();
  const [m, setM] = useState(null);
  const [erreur, setErreur] = useState('');
  const [photosClient, setPhotosClient] = useState([]);
  const [evenements, setEvenements] = useState([]);
  const [question, setQuestion] = useState(null); // bulle de confirmation avant une action
  const [bulle, setBulle] = useState(null); // bulle « c'est noté » ou nouvelle du client

  async function charger() {
    const { data, error } = await supabase.from('requetes').select('*, devis_lignes(*)').eq('id', id).maybeSingle();
    if (error || !data) { setErreur('Mission introuvable.'); return; }
    data.devis_lignes = (data.devis_lignes || []).sort((a, b) => a.position - b.position);
    setM(data);
    const { data: ev } = await supabase.from('mission_evenements').select('etape, created_at').eq('requete_id', id).order('id');
    setEvenements(ev || []);
    if (data.photos?.length) {
      const { data: s } = await supabase.storage.from('requetes').createSignedUrls(data.photos, 3600);
      setPhotosClient((s || []).map((x) => x.signedUrl).filter(Boolean));
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/connexion');
      else charger();
    });
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // En route : la position est envoyée au client toutes les 15 s tant que cette page reste ouverte
  useEffect(() => {
    if (m?.etape !== 'en_route' || !('geolocation' in navigator)) return undefined;
    let dernier = 0;
    const veille = navigator.geolocation.watchPosition((x) => {
      if (Date.now() - dernier < 15000) return;
      dernier = Date.now();
      supabase.rpc('maj_position_mission', { p_id: m.id, p_lat: x.coords.latitude, p_lng: x.coords.longitude });
    }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
    return () => navigator.geolocation.clearWatch(veille);
  }, [m?.etape, m?.id]);

  // Mission acceptée, page ouverte : si le prestataire s'éloigne de plus de 150 m sans avoir appuyé
  // sur « J'ai bougé », le départ est signalé tout seul et le client suit le trajet.
  useEffect(() => {
    if (m?.etape !== 'acceptee' || !('geolocation' in navigator)) return undefined;
    let depart = null;
    let fait = false;
    const veille = navigator.geolocation.watchPosition((x) => {
      const ici = { lat: x.coords.latitude, lng: x.coords.longitude };
      if (x.coords.accuracy > 100) return; // position trop imprécise
      if (!depart) { depart = ici; return; }
      if (!fait && distanceKm(depart, ici) >= 0.15) {
        fait = true;
        supabase.rpc('partir_mission', { p_id: m.id, p_lat: ici.lat, p_lng: ici.lng }).then(({ error }) => {
          if (!error) { setBulle({ message: 'Départ détecté : le client suit maintenant votre trajet.', ton: 'vert' }); charger(); }
        });
      }
    }, () => {}, { enableHighAccuracy: true, maximumAge: 10000 });
    return () => navigator.geolocation.clearWatch(veille);
  }, [m?.etape, m?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Le client répond au devis : mise à jour en direct (et relecture toutes les 20 s en secours)
  useEffect(() => {
    const canal = supabase.channel(`mission-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'requetes', filter: `id=eq.${id}` }, (p) => {
        if (p.new.etape !== m?.etape) charger();
        else setM((x) => (x ? { ...x, client_pos_lat: p.new.client_pos_lat, client_pos_lng: p.new.client_pos_lng, client_pos_le: p.new.client_pos_le, presta_lat: p.new.presta_lat, presta_lng: p.new.presta_lng, presta_pos_le: p.new.presta_pos_le } : x));
      })
      // Réponses du client (arrivée confirmée, devis accepté…) : bulle animée
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mission_evenements', filter: `requete_id=eq.${id}` }, (p) => {
        if (BULLES.pro[p.new.etape]) setBulle({ message: BULLES.pro[p.new.etape], ton: p.new.etape.endsWith('contestee') || p.new.etape === 'devis_refuse' ? 'rouge' : 'vert' });
        charger();
      })
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [id, m?.etape]); // eslint-disable-line react-hooks/exhaustive-deps

  // En attente du client : on vérifie toutes les 20 s s'il a répondu au devis
  useEffect(() => {
    if (!['devis_a_valider', 'devis_envoye'].includes(m?.etape) && !(m?.etape === 'arrive' && !m?.arrivee_confirmee_le)) return undefined;
    const t = setInterval(charger, 20000);
    return () => clearInterval(t);
  }, [m?.etape, m?.arrivee_confirmee_le]); // eslint-disable-line react-hooks/exhaustive-deps

  async function appeler(fn, args) {
    setErreur('');
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErreur(error.message); return null; }
    await charger();
    return data ?? true;
  }

  if (erreur && !m) return <><Retour href="/pro" /><p className="vide">{erreur}</p></>;
  if (!m) return <p className="vide">Chargement…</p>;

  const metier = trouverMetier(m.metier_slug);
  const etape = ETAPES[m.etape] || { nom: m.statut, classe: '' };
  const client = m.latitude != null ? { lat: m.latitude, lng: m.longitude } : null;

  async function partir() {
    let pos = null;
    try { pos = await demanderPosition(); } catch { /* sans GPS : le client voit seulement l'étape */ }
    return appeler('partir_mission', { p_id: m.id, p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
  }

  // Chaque étape : bulle « êtes-vous sûr ? » puis bulle « c'est noté »
  function demander(message, label, action, reussite) {
    setBulle(null);
    setQuestion({
      message, label,
      action: async () => {
        setQuestion(null);
        if (await action()) setBulle({ message: reussite, ton: 'vert' });
      },
    });
  }
  const bouger = () => demander('Vous partez maintenant chez le client ?', "Oui, j'ai bougé", partir,
    "C'est noté : vous avez bougé. Le client et Yawilink sont prévenus.");
  const arriver = () => demander('Vous êtes bien chez le client ?', 'Oui, je suis arrivé', () => appeler('arriver_mission', { p_id: m.id }),
    'Arrivée signalée. Le client va la confirmer.');

  return (
    <>
      <div className="ligne">
        <Retour href="/pro" />
        <div className="pile" style={{ gap: 4 }}>
          <h1 style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 10 }}><IconeMetier slug={m.metier_slug} taille={36} /> Mission {metier?.nom?.toLowerCase()}</h1>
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
        <span className="petit titre-icone"><UserRound size={15} /> {m.client_nom || 'Client'} · {m.client_telephone}</span>
        {m.repere && <span className="petit titre-icone"><MapPin size={15} /> {m.repere}</span>}
        {client && m.etape !== 'a_accepter' && !['acceptee', 'en_route'].includes(m.etape) && (
          <>
            <Carte hauteur={180} points={[{ ...client, type: 'client', titre: 'Client' }]} />
            <a className="btn btn-blanc btn-petit" href={`https://www.google.com/maps/dir/?api=1&destination=${client.lat},${client.lng}`} target="_blank" rel="noreferrer"><Navigation size={18} /> Itinéraire jusqu'au client</a>
          </>
        )}
        {m.etape !== 'a_accepter' && (
          <a className="btn btn-blanc btn-petit" href={lienAppel(m.client_telephone)}><Phone size={18} /> Appeler le client</a>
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

      {/* ---------- 2. Trajet ---------- */}
      {m.etape === 'acceptee' && (
        <section className="carte">
          <h2>Prêt à partir ?</h2>
          <p className="petit">Appuyez quand vous partez. Si vous oubliez, le départ est détecté tout seul dès que vous vous éloignez, tant que cette page reste ouverte.</p>
          <button className="btn btn-vert" onClick={bouger}><Car size={20} /> J'ai bougé</button>
        </section>
      )}
      {m.etape === 'en_route' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2 className="titre-icone"><CircleCheck size={19} /> Vous avez bougé</h2>
          <p className="petit">Le client et Yawilink suivent votre trajet. Votre position est partagée tant que cette page reste ouverte.</p>
        </section>
      )}
      {['acceptee', 'en_route'].includes(m.etape) && (client || m.client_pos_lat != null) && (
        <section className="carte">
          <h2 className="titre-icone"><Navigation size={19} /> Trajet jusqu'au client</h2>
          <SuiviDirect mission={m} role="pro" />
        </section>
      )}

      {/* ---------- Code de service : confirme la rencontre et lance le service ---------- */}
      {['acceptee', 'en_route', 'arrive'].includes(m.etape) && !m.code_valide_le && (
        <>
          <SaisieCode id={m.id} onValide={async () => { await charger(); setBulle({ message: 'Code validé : le service a commencé. Le client et Yawilink sont prévenus.', ton: 'vert' }); }} />
          {m.etape !== 'arrive' && (
            <button className="btn btn-blanc btn-petit" onClick={arriver}><MapPin size={18} /> Le client n'a pas son code : signaler mon arrivée</button>
          )}
        </>
      )}

      {m.arrivee_le && !['a_accepter', 'acceptee', 'en_route'].includes(m.etape) && m.etape !== 'facturee' && (
        m.code_valide_le
          ? <div className="info">Code validé à {new Date(m.code_valide_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} : le service a commencé.</div>
          : m.arrivee_confirmee_le
          ? <div className="info">Arrivée confirmée par le client à {new Date(m.arrivee_confirmee_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
          : <div className="carte carte-alerte" style={{ gap: 6 }}>
              <b className="titre-icone"><MapPin size={17} /> Vous avez signalé votre arrivée</b>
              <span className="petit">Saisissez le code du client ci-dessus, ou attendez sa confirmation. Vous pouvez commencer le diagnostic.</span>
            </div>
      )}

      {/* ---------- 3. Diagnostic ---------- */}
      {m.etape && !['a_accepter', 'acceptee', 'en_route'].includes(m.etape) && (
        DIAG_MODIFIABLE.includes(m.etape)
          ? <Diagnostic mission={m} onEnregistre={charger} setErreur={setErreur} />
          : <section className="carte"><h2>Diagnostic</h2><p style={{ fontSize: 15 }}>{m.diagnostic}</p></section>
      )}

      {/* ---------- 4. Devis ---------- */}
      {m.diagnostic && ['diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_refuse', 'devis_accepte', 'travaux', 'facturee'].includes(m.etape) && (
        DEVIS_MODIFIABLE.includes(m.etape)
          ? <Devis mission={m} onChange={charger} setErreur={setErreur} />
          : <DevisLecture lignes={m.devis_lignes} total={m.montant_total} frais={m.frais_yawilink} sousTotal={m.frais_yawilink > 0 ? m.montant_prestataire : null} titre={m.etape === 'facturee' ? 'Détail facturé' : 'Devis accepté par le client'} />
      )}

      {/* ---------- 5. Travaux et facture ---------- */}
      {m.etape === 'devis_accepte' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2 className="titre-icone"><CircleCheck size={19} /> Le client a accepté le devis</h2>
          <p className="petit">Prévenez-le quand vous commencez : il suit l'avancement dans l'application.</p>
          <button className="btn btn-vert" onClick={() => demander('Vous commencez les travaux maintenant ?', 'Oui, je commence', () => appeler('commencer_travaux', { p_id: m.id }),
            'C\'est noté : le client voit que les travaux ont commencé.')}><Hammer size={20} /> Je commence les travaux</button>
        </section>
      )}
      {m.etape === 'travaux' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2 className="titre-icone"><Hammer size={19} /> Travaux en cours</h2>
          <p className="petit">Quand c'est fini, générez la facture : le client la reçoit aussitôt dans son espace Yawilink.</p>
          <button className="btn btn-vert" onClick={() => demander('Les travaux sont terminés ?', 'Oui, envoyer la facture', () => appeler('terminer_mission', { p_id: m.id }),
            `Facture de ${gnf(m.montant_total)} envoyée au client.`)}>Travaux terminés : envoyer la facture</button>
        </section>
      )}
      {m.etape === 'facturee' && (
        <section className="carte" style={{ borderColor: 'var(--vert)' }}>
          <h2 className="titre-icone"><Receipt size={19} /> Facture {m.facture_numero} envoyée</h2>
          <p>Total client : <b>{gnf(m.montant_total)}</b> · {new Date(m.facture_le).toLocaleDateString('fr-FR')}</p>
          {m.frais_yawilink > 0 && <p className="petit">Votre part : {gnf(m.montant_prestataire)} · frais Yawilink : {gnf(m.frais_yawilink)}</p>}
          <p className="petit">Le client l'a reçue dans son espace Yawilink.</p>
          <a className="btn btn-blanc btn-petit" href={`/mission/${m.client_token}`} target="_blank" rel="noreferrer">Voir la facture</a>
        </section>
      )}

      {m.etape && m.etape !== 'a_accepter' && (
        <section className="carte">
          <h2>Mes étapes</h2>
          <SuiviEtapes mission={m} evenements={evenements} role="pro" />
        </section>
      )}

      {question && (
        <Papillon ton="jaune" message={question.message}
          actions={[{ label: 'Pas encore', onClick: () => setQuestion(null) }, { label: question.label, classe: 'btn-vert', onClick: question.action }]} />
      )}
      {!question && bulle && <Papillon message={bulle.message} ton={bulle.ton} onFermer={() => setBulle(null)} />}

      {/* ---------- Messages avec le client ---------- */}
      {m.etape && m.etape !== 'a_accepter' && (
        <Chat requeteId={m.id} monRole="prestataire" titre="Messages avec le client" vide="Écrivez au client : heure d'arrivée, question sur la panne…" />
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
          <span className="frise-rond">{i < actuel ? <Check strokeWidth={3} /> : i + 1}</span>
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
      <p className="petit">Décrivez la panne constatée et prenez-la en photo. Le client verra ce diagnostic avec le devis, dans l'application.</p>
      <textarea rows={4} maxLength={2000} placeholder="Ex. : thermostat bloqué fermé, plus de liquide de refroidissement. Durite en bon état." value={texte} onChange={(e) => setTexte(e.target.value)} />
      <div className="grille3">
        {photos.map((p) => (
          <div key={p.chemin} className="vignette">
            <img src={p.apercu} alt="Photo du diagnostic" className="photo" />
            <button type="button" className="vignette-retirer" onClick={() => setPhotos((ps) => ps.filter((x) => x.chemin !== p.chemin))} aria-label="Retirer"><X size={16} /></button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" className="ajout-photo" onClick={() => champ.current?.click()} disabled={envoi}>
            <Camera size={26} /><span>Photo de la panne</span>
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

function Devis({ mission: m, onChange, setErreur }) {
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
    if (envoyer && !confirm(`Envoyer ce devis de ${gnf(total)} à Yawilink ? L'équipe ajoute ses frais puis l'envoie au client.`)) return;
    setEnvoi(true);
    const { error } = await supabase.rpc('enregistrer_devis', {
      p_id: m.id,
      p_envoyer: envoyer,
      p_lignes: propres.map((l) => ({ categorie: l.categorie, libelle: String(l.libelle).trim(), quantite: Number(l.quantite), prix_unitaire: Math.round(Number(l.prix_unitaire)) })),
    });
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    onChange();
  }

  return (
    <section className="carte">
      <div className="entete"><h2>Devis</h2><span className="petit">Montants en GNF</span></div>
      {m.etape === 'devis_refuse' && <div className="erreur">Le client a refusé le devis. Modifiez-le puis renvoyez-le, ou écrivez-lui ci-dessous.</div>}
      {m.etape === 'devis_a_valider' && <div className="info">Devis chez Yawilink : l'équipe ajoute ses frais puis l'envoie au client. Vous serez prévenu.</div>}
      {m.etape === 'devis_envoye' && <div className="info">Envoyé au client par Yawilink le {new Date(m.devis_envoye_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} : {gnf(m.montant_total)} pour le client{m.frais_yawilink > 0 ? `, dont ${gnf(m.frais_yawilink)} de frais Yawilink` : ''}. En attente de sa réponse… (si vous le modifiez, il repasse par Yawilink)</div>}

      {lignes.map((l, i) => (
        <div key={i} className="ligne-devis">
          <div className="ligne" style={{ gap: 8 }}>
            <select value={l.categorie} onChange={(e) => maj(i, 'categorie', e.target.value)} aria-label="Type" style={{ width: 'auto', flex: 'none', height: 44 }}>
              {Object.entries(CATEGORIES_LIGNE).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
            <button type="button" className="retirer-ligne" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} aria-label="Supprimer la ligne"><Trash2 size={18} /></button>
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

      <div className="total-devis"><span>Votre total</span><b>{gnf(total)}</b></div>

      <div className="grille2" style={{ gap: 8 }}>
        <button className="btn btn-blanc btn-petit" disabled={envoi} onClick={() => sauver(false)}>Enregistrer</button>
        <button className="btn btn-vert btn-petit" disabled={envoi} onClick={() => sauver(true)}>{m.etape === 'diagnostic_fait' ? 'Envoyer à Yawilink' : 'Renvoyer à Yawilink'}</button>
      </div>
    </section>
  );
}
