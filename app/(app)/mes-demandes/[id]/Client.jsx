'use client';
import { useParametre } from '@/lib/parametre';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { trouverMetier } from '@/lib/metiers';
import { lienAppel, TELEPHONE_YAWILINK } from '@/lib/config';
import { gnf, BULLES, rangEtape } from '@/lib/mission';
import SuiviDirect, { CodeClient, usePartagePosition } from '@/components/SuiviDirect';
import Chat from '@/components/Chat';
import DevisLecture from '@/components/DevisLecture';
import FactureCarte from '@/components/FactureCarte';
import SuiviEtapes from '@/components/SuiviEtapes';
import Papillon from '@/components/Papillon';
import Retour from '@/components/Retour';
import RechercheEnCours from '@/components/RechercheEnCours';
import { BadgeCheck, Car, MapPin, Printer } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';
import { T, useT } from '@/lib/affichage';

// Suivi d'une demande par le client, en direct : étapes, carte, devis, facture, messages
export default function SuiviDemande() {
  const t = useT();
  const id = useParametre('id');
  const [r, setR] = useState(undefined);
  const [evenements, setEvenements] = useState([]);
  const [presta, setPresta] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const etapeActuelle = useRef(null);
  const [bulle, setBulle] = useState(null); // étape qui vient d'arriver en direct
  const [pasEncore, setPasEncore] = useState(false); // le client a répondu « Pas encore »
  const [partager, setPartager] = useState(true); // réglage « partager ma position pendant une mission »

  // Réglage du membre (page Confidentialité) ; si la base n'a pas encore ce réglage : partage proposé
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      supabase.from('profils').select('partager_position').eq('user_id', data.user.id).maybeSingle()
        .then(({ data: p, error }) => { if (!error && p && p.partager_position === false) setPartager(false); });
    });
  }, []);
  const enCours = r && ['acceptee', 'en_route', 'arrive'].includes(r.etape) && !r.code_valide_le && r.statut !== 'annulee';
  const etatPartage = usePartagePosition(Boolean(enCours && partager), (lat, lng) => {
    supabase.rpc('maj_position_client', { p_id: id, p_lat: lat, p_lng: lng });
  });

  async function charger() {
    const { data } = await supabase.from('requetes').select('*, devis_lignes(*)').eq('id', id).maybeSingle();
    if (!data) { setR(null); return; }
    data.devis_lignes = (data.devis_lignes || []).sort((a, b) => a.position - b.position);
    const avant = etapeActuelle.current;
    etapeActuelle.current = `${data.etape}/${data.statut}/${data.arrivee_confirmee_le || ''}`;
    // Nouvelle étape pendant que la page est ouverte : petite bulle animée
    if (avant && !avant.startsWith(`${data.etape}/`) && BULLES.client[data.etape] && data.etape !== 'arrive') setBulle(BULLES.client[data.etape]);
    if (avant && data.code_valide_le && !avant.endsWith(data.arrivee_confirmee_le || '§')) setBulle(BULLES.client.code_valide);
    if (data.etape !== 'arrive') setPasEncore(false);
    setR(data);
    const { data: ev } = await supabase.from('mission_evenements').select('etape, created_at').eq('requete_id', id).order('id');
    setEvenements(ev || []);
    if (data.prestataire_id && ['acceptee', 'en_route', 'arrive', 'diagnostic_fait', 'devis_a_valider', 'devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee'].includes(data.etape)) {
      const { data: p } = await supabase.from('prestataires').select('nom, photo_url, note_moyenne, nb_avis, nb_terminees').eq('id', data.prestataire_id).maybeSingle();
      setPresta(p);
    } else setPresta(null);
  }

  useEffect(() => {
    charger();
    // Étapes et position du prestataire en direct
    const canal = supabase.channel(`demande-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'requetes', filter: `id=eq.${id}` }, (p) => {
        if (`${p.new.etape}/${p.new.statut}/${p.new.arrivee_confirmee_le || ''}` !== etapeActuelle.current) charger(); // nouvelle étape : tout relire
        else setR((x) => (x ? { ...x, presta_lat: p.new.presta_lat, presta_lng: p.new.presta_lng, presta_pos_le: p.new.presta_pos_le, client_pos_lat: p.new.client_pos_lat, client_pos_lng: p.new.client_pos_lng, client_pos_le: p.new.client_pos_le } : x)); // positions
      })
      .subscribe();
    // Secours si le temps réel n'est pas activé : on relit toutes les 30 s
    const t = setInterval(charger, 30000);
    return () => { supabase.removeChannel(canal); clearInterval(t); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function repondre(accepte) {
    if (!accepte && !confirm('Refuser ce devis ? Le prestataire pourra vous en proposer un autre.')) return;
    setEnvoi(true); setErreur('');
    const { error } = await supabase.rpc('repondre_devis_client', { p_id: id, p_accepte: accepte });
    setEnvoi(false);
    if (error) setErreur(error.message); else charger();
  }

  async function confirmerArrivee(oui) {
    setEnvoi(true); setErreur('');
    const { error } = await supabase.rpc('confirmer_arrivee', { p_id: id, p_oui: oui });
    setEnvoi(false);
    if (error) { setErreur(error.message); return; }
    if (!oui) setPasEncore(true);
    charger();
  }

  if (r === undefined) return <p className="vide"><T>Chargement…</T></p>;
  if (r === null) return <><Retour href="/mes-demandes" /><p className="vide"><T>Demande introuvable dans votre compte.</T></p></>;

  const m = trouverMetier(r.metier_slug);
  const rang = rangEtape(r.etape);
  const aConfirmer = r.etape === 'arrive' && r.arrivee_le && !r.arrivee_confirmee_le;
  const annulee = r.statut === 'annulee';

  return (
    <>
      <div className="ligne">
        <Retour href="/mes-demandes" />
        <div className="pile" style={{ gap: 2 }}>
          <h1 style={{ fontSize: 22, display: 'flex', alignItems: 'center', gap: 10 }}><IconeMetier slug={r.metier_slug} taille={36} /> {m?.nom}</h1>
          <span className="petit">« {r.description} »</span>
        </div>
      </div>

      {annulee && <div className="erreur">Cette demande a été annulée. Une question ? Appelez Yawilink au {TELEPHONE_YAWILINK}.</div>}

      {/* ---------- Recherche en cours : personne n'a encore accepté ---------- */}
      {!annulee && !r.prestataire_id && r.statut !== 'terminee' && <RechercheEnCours demande={r} metierNom={m?.nom} onChange={charger} />}

      {/* ---------- Le prestataire ---------- */}
      {presta && (
        <section className="carte ligne" style={{ flexDirection: 'row', alignItems: 'center' }}>
          {presta.photo_url ? <img src={presta.photo_url} alt="" className="avatar" style={{ width: 52, height: 52 }} /> : <div className="avatar" style={{ width: 52, height: 52, fontSize: 22 }}><IconeMetier slug={r.metier_slug} nu taille={52} /></div>}
          <div className="pile" style={{ gap: 2 }}>
            <b>{presta.nom}</b>
            <span className="badge"><BadgeCheck size={14} /> <T>Prestataire vérifié</T></span>
            <span className="petit">{presta.nb_avis ? `${presta.note_moyenne}/5 · ${presta.nb_avis} avis` : `${presta.nb_terminees || 0} intervention(s)`}</span>
          </div>
        </section>
      )}

      {/* ---------- Code de service : à donner au prestataire quand il arrive ---------- */}
      {enCours && <CodeClient id={r.id} />}
      {r.code_valide_le && !['facturee'].includes(r.etape) && (
        <div className="info">{t('Service commencé à {h} : le prestataire a saisi votre code.', { h: new Date(r.code_valide_le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) })}</div>
      )}

      {/* ---------- Suivi en direct : les deux positions, la direction, le temps estimé ---------- */}
      {['acceptee', 'en_route'].includes(r.etape) && (
        <section className="carte">
          <h2 className="titre-icone"><Car size={19} /> {r.etape === 'en_route' ? t('{nom} arrive', { nom: presta?.nom || t('Le prestataire') }) : t('{nom} va bientôt partir', { nom: presta?.nom || t('Le prestataire') })}</h2>
          <SuiviDirect mission={r} role="client" nomPresta={presta?.nom} />
          <div className={`partage-pos ${etatPartage === 'partage' ? '' : 'off'}`}>
            <i />
            <span>
              {etatPartage === 'partage' && <T>Votre position est partagée avec le prestataire jusqu'à son arrivée.</T>}
              {etatPartage === 'refuse' && <T>Localisation refusée : le prestataire voit seulement l'adresse de votre demande.</T>}
              {etatPartage === 'inactif' && <T>Votre position n'est pas partagée.</T>}
              {etatPartage === 'indisponible' && <T>Position introuvable. Activez le GPS.</T>}
            </span>
            <button type="button" onClick={() => setPartager((x) => !x)} style={{ font: "inherit", marginLeft: "auto", whiteSpace: "nowrap", background: "none", border: 0, color: "var(--vert-texte)", fontWeight: 600, cursor: "pointer" }}>
              <T>{partager ? 'Arrêter' : 'Partager'}</T>
            </button>
          </div>
        </section>
      )}

      {/* ---------- Arrivée : le client confirme ---------- */}
      {aConfirmer && (
        <section className="carte carte-alerte">
          <h2 className="titre-icone"><MapPin size={19} /> {t('{nom} dit qu\'il est arrivé', { nom: presta?.nom || t('Le prestataire') })}</h2>
          <p className="petit"><T>{pasEncore ? 'Yawilink et le prestataire sont prévenus. Dès qu\'il est là, confirmez ici.' : 'Il est bien devant vous ? Donnez-lui votre code de service, ou confirmez ici.'}</T></p>
          <div className="grille2" style={{ gap: 8 }}>
            <button className="btn btn-blanc btn-petit" disabled={envoi || pasEncore} onClick={() => confirmerArrivee(false)}><T>Pas encore</T></button>
            <button className="btn btn-vert btn-petit" disabled={envoi} onClick={() => confirmerArrivee(true)}><T>Oui, il est arrivé</T></button>
          </div>
        </section>
      )}
      {['diagnostic_fait', 'devis_a_valider'].includes(r.etape) && (
        <div className="info"><T>Diagnostic fait. Le prestataire prépare votre devis, Yawilink le vérifie puis vous l'envoie ici.</T></div>
      )}

      {/* ---------- Devis à accepter ---------- */}
      {['devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux'].includes(r.etape) && r.diagnostic && (
        <section className="carte">
          <h2><T>Diagnostic du prestataire</T></h2>
          <p style={{ fontSize: 15 }}>{r.diagnostic}</p>
        </section>
      )}
      {r.etape === 'facturee' && <FactureCarte numero={r.facture_numero} le={r.facture_le} prestataire={presta?.nom} client={r.client_nom} service={m?.nom} total={r.montant_total} />}
      {['devis_envoye', 'devis_accepte', 'devis_refuse', 'travaux', 'facturee'].includes(r.etape) && r.devis_lignes.length > 0 && (
        <DevisLecture lignes={r.devis_lignes} total={r.montant_total} frais={r.frais_yawilink} titre={t(r.etape === 'facturee' ? 'Détail de la facture' : 'Devis')} />
      )}
      {erreur && <div className="erreur"><T>{erreur}</T></div>}
      {r.etape === 'devis_envoye' && (
        <div className="pile">
          <button className="btn btn-vert" disabled={envoi} onClick={() => repondre(true)}>J'accepte le devis · {gnf(r.montant_total)}</button>
          <button className="btn btn-rouge btn-petit" disabled={envoi} onClick={() => repondre(false)}><T>Refuser</T></button>
          <p className="petit" style={{ textAlign: 'center' }}><T>Une question sur le devis ? Écrivez au prestataire ci-dessous.</T></p>
        </div>
      )}
      {r.etape === 'devis_refuse' && <div className="info"><T>Vous avez refusé le devis. Le prestataire peut vous en proposer un nouveau.</T></div>}

      {/* ---------- Facture ---------- */}
      {r.etape === 'facturee' && (
        <>
          <section className="carte pas-imprimer">
            <h2><T>Paiement</T></h2>
            <p className="petit">Le paiement Orange Money et MTN MoMo dans l'application arrive bientôt. Pour l'instant, réglez {gnf(r.montant_total)} au prestataire.</p>
            <button className="btn btn-blanc btn-petit" onClick={() => window.print()}><Printer size={18} /> <T>Imprimer / enregistrer en PDF</T></button>
          </section>
        </>
      )}

      {/* ---------- Étapes ---------- */}
      {!annulee && r.prestataire_id && (
        <section className="carte pas-imprimer">
          <h2><T>Suivi</T></h2>
          <SuiviEtapes mission={r} evenements={evenements} role="client" />
          {rang <= 1 && <p className="petit"><T>Notre équipe cherche le prestataire le plus proche. Vous recevrez une notification ici.</T></p>}
        </section>
      )}

      <div className="pas-imprimer" style={{ display: 'contents' }}>
        <Chat requeteId={r.id} monRole="client" titre={presta ? t('Messages avec {nom}', { nom: presta.nom }) : t('Messages avec Yawilink')} vide={t('Une précision, une question ? Écrivez ici.')} />
        <a href={lienAppel()} className="petit" style={{ textAlign: 'center' }}>Besoin d'aide ? Appelez Yawilink 24h/24 : {TELEPHONE_YAWILINK}</a>
      </div>

      {/* Bulles animées : arrivée à confirmer, ou nouvelle étape */}
      {aConfirmer && !pasEncore ? (
        <Papillon ton="jaune" message={t('{nom} dit qu\'il est arrivé', { nom: presta?.nom || t('Le prestataire') })} sous={t('Il est bien là ?')}
          actions={[
            { label: t('Pas encore'), onClick: () => confirmerArrivee(false), disabled: envoi },
            { label: t('Oui, il est arrivé'), classe: 'btn-vert', onClick: () => confirmerArrivee(true), disabled: envoi },
          ]} />
      ) : bulle && <Papillon message={bulle} onFermer={() => setBulle(null)} />}
    </>
  );
}
