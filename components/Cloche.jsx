'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

// En-tête : notifications de l'application (client, prestataire, admin) + accès à l'espace de chacun
export default function Cloche() {
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [notifs, setNotifs] = useState([]);
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef(null);

  async function charger() {
    const { data } = await supabase.from('notifications').select('*').order('id', { ascending: false }).limit(30);
    setNotifs(data || []);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => ecoute.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setNotifs([]); return undefined; }
    charger();
    const canal = supabase.channel(`notifs-${session.user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${session.user.id}` },
        (p) => setNotifs((ns) => [p.new, ...ns]))
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [session?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fermer le menu en touchant ailleurs
  useEffect(() => {
    if (!ouvert) return undefined;
    const fermer = (e) => { if (!boite.current?.contains(e.target)) setOuvert(false); };
    document.addEventListener('pointerdown', fermer);
    return () => document.removeEventListener('pointerdown', fermer);
  }, [ouvert]);

  async function ouvrir(n) {
    setOuvert(false);
    if (!n.lu) {
      setNotifs((ns) => ns.map((x) => (x.id === n.id ? { ...x, lu: true } : x)));
      await supabase.from('notifications').update({ lu: true }).eq('id', n.id);
    }
    if (n.lien) router.push(n.lien);
  }

  async function toutLu() {
    setNotifs((ns) => ns.map((x) => ({ ...x, lu: true })));
    await supabase.from('notifications').update({ lu: true }).eq('lu', false);
  }

  const nonLues = notifs.filter((n) => !n.lu).length;
  const client = session?.user?.is_anonymous;

  return (
    <div className="entete-droite" ref={boite}>
      {client
        ? <Link href="/mes-demandes" className="lien-entete">Mes demandes</Link>
        : <Link href={session ? '/pro' : '/pro/connexion'} className="lien-entete">Espace pro</Link>}
      {session && (
        <button className="cloche" onClick={() => setOuvert((o) => !o)} aria-label={`Notifications${nonLues ? ` (${nonLues} non lues)` : ''}`}>
          🔔{nonLues > 0 && <span className="cloche-nb">{nonLues > 9 ? '9+' : nonLues}</span>}
        </button>
      )}
      {ouvert && (
        <div className="notifs" role="menu">
          <div className="entete" style={{ padding: '12px 14px 6px' }}>
            <b>Notifications</b>
            {nonLues > 0 && <button className="lien-bouton" onClick={toutLu}>Tout marquer lu</button>}
          </div>
          {notifs.length === 0 && <p className="petit" style={{ padding: 14 }}>Aucune notification pour le moment.</p>}
          {notifs.map((n) => (
            <button key={n.id} className={`notif ${n.lu ? '' : 'non-lue'}`} onClick={() => ouvrir(n)} role="menuitem">
              <b>{n.titre}</b>
              {n.texte && <span>{n.texte}</span>}
              <span className="petit" style={{ fontSize: 12 }}>{new Date(n.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
