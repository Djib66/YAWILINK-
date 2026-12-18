'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { demanderPosition, distanceKm, formaterDistance } from '@/lib/position';
import { trouverMetier } from '@/lib/metiers';
import { ETAPES, gnf } from '@/lib/mission';
import { BadgeCheck, ChevronRight, Star, Store } from 'lucide-react';
import IconeMetier from '@/components/IconeMetier';
import ActiverNotifications from '@/components/ActiverNotifications';
import OffresProches from '@/components/OffresProches';

const STATUTS = {
  en_attente: 'Votre dossier est en cours de vérification. Votre profil sera visible dès sa validation.',
  refuse: 'Votre dossier a été refusé.',
  suspendu: 'Votre profil est suspendu. Contactez l\'équipe Yawilink.',
};

export default function EspacePro() {
  const router = useRouter();
  const [p, setP] = useState(null);
  const [missions, setMissions] = useState([]);
  const [message, setMessage] = useState('');

  async function charger(uid) {
    const { data: presta } = await supabase.from('prestataires')
      .select('id, nom, statut, motif_refus, note_moyenne, nb_avis, latitude, longitude').eq('user_id', uid).maybeSingle();
    if (!presta) { router.replace('/pro/inscription'); return; }
    setP(presta);
    // Missions envoyées par l'équipe Yawilink (demandes clients des pages /service)
    const { data: mis } = await supabase.from('requetes')
      .select('id, metier_slug, description, etape, statut, montant_total, repere, created_at, latitude, longitude')
      .eq('prestataire_id', presta.id).order('created_at', { ascending: false }).limit(50);
    setMissions(mis || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) router.replace('/connexion');
      else charger(data.session.user.id);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function majAtelier() {
    setMessage('');
    try {
      const pos = await demanderPosition();
      const { error } = await supabase.from('prestataires').update({ latitude: pos.lat, longitude: pos.lng }).eq('id', p.id);
      if (error) throw error;
      setP({ ...p, latitude: pos.lat, longitude: pos.lng });
      setMessage('Position de l\'atelier mise à jour.');
    } catch (e) { setMessage(e.message); }
  }

  async function deconnexion() {
    await supabase.auth.signOut();
    router.replace('/connexion');
  }

  if (!p) return <p className="vide">Chargement…</p>;
  const nb = (f) => missions.filter(f).length;

  return (
    <>
      <div className="entete">
        <span className="surtitre">Espace pro</span>
        {p.statut === 'valide' && <span className="badge"><BadgeCheck size={14} /> Vérifié</span>}
      </div>
      <ActiverNotifications />
      {p.statut !== 'valide' && (
        <div className={p.statut === 'en_attente' ? 'info' : 'erreur'}>
          {STATUTS[p.statut]}{p.statut === 'refuse' && p.motif_refus ? ` Motif : ${p.motif_refus}` : ''}
        </div>
      )}
      {p.latitude == null && (
        <div className="erreur" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          Ajoutez la position de votre atelier pour apparaître avec la distance chez les clients.
          <button className="btn btn-blanc btn-petit" onClick={majAtelier}>Je suis à mon atelier : enregistrer ma position</button>
        </div>
      )}
      {message && <div className="info">{message}</div>}
      <Link href="/pro/profil" className="carte carte-lien" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, background: 'linear-gradient(135deg, var(--vert-fonce), var(--vert))', color: '#fff', border: 'none' }}>
        <span className="option-icone" style={{ color: '#fff' }}><Store size={24} /></span>
        <span className="pile" style={{ gap: 2, flex: 1 }}>
          <b style={{ fontSize: 16 }}>Mon profil sur la marketplace</b>
          <span style={{ fontSize: 13.5, opacity: .9 }}>Services, prix, réalisations : soignez-le pour recevoir plus de clients.</span>
        </span>
        <ChevronRight size={20} />
      </Link>
      {p.statut === 'valide' && <OffresProches prestataireId={p.id} />}
      <h1 style={{ fontSize: 24 }}>Mes missions</h1>
      <div className="grille3">
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb((x) => x.etape === 'a_accepter')}</b><span className="petit" style={{ fontSize: 12 }}>À accepter</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{nb((x) => x.etape && !['a_accepter', 'facturee'].includes(x.etape))}</b><span className="petit" style={{ fontSize: 12 }}>En cours</span></div>
        <div className="carte" style={{ gap: 4, padding: 12 }}><b style={{ fontSize: 20 }}>{p.nb_avis ? <span className="note-etoiles"><Star size={18} /> {p.note_moyenne}</span> : '—'}</b><span className="petit" style={{ fontSize: 12 }}>Ma note</span></div>
      </div>
      {missions.length === 0 && <p className="petit">Aucune mission pour le moment. Vous recevrez une notification dès qu'un client proche a besoin de vous.</p>}
      {missions.map((x) => {
        const met = trouverMetier(x.metier_slug);
        const et = ETAPES[x.etape];
        const aFaire = x.etape && !['facturee', 'devis_envoye', 'devis_a_valider'].includes(x.etape);
        return (
          <Link key={x.id} href={`/pro/mission/${x.id}`} className={`carte carte-lien ${x.etape === 'a_accepter' ? 'carte-alerte' : ''}`} style={{ gap: 8 }}>
            <div className="entete">
              <span className={`etat ${et?.classe || ''}`}>{et?.court || x.statut}</span>
              <span className="petit" style={{ fontSize: 12 }}>{new Date(x.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </div>
            <b style={{ fontSize: 15, display: 'flex', gap: 10, alignItems: 'center' }}><IconeMetier slug={x.metier_slug} taille={32} /> {x.description}</b>
            <span className="petit">
              {x.latitude != null && p.latitude != null ? `${formaterDistance(distanceKm({ lat: p.latitude, lng: p.longitude }, { lat: x.latitude, lng: x.longitude }))} de l'atelier` : (x.repere || '')}
              {x.montant_total ? ` · ${gnf(x.montant_total)}` : ''}
            </span>
            {aFaire && <span className="action-suivante">{x.etape === 'a_accepter' ? 'Accepter ou refuser' : 'Continuer'} <ChevronRight size={15} style={{ verticalAlign: -3 }} /></span>}
          </Link>
        );
      })}

      {p.latitude != null && <button className="btn btn-blanc btn-petit" onClick={majAtelier}>Mettre à jour la position de mon atelier</button>}
      <button className="btn btn-blanc btn-petit" onClick={deconnexion}>Se déconnecter</button>
    </>
  );
}
