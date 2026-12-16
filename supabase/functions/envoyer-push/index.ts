// Fonction Supabase « envoyer-push » : envoie une notification Yawilink sur les téléphones du membre,
// même quand l'application est fermée. Appelée par la base à chaque nouvelle notification.
// Sûre sans mot de passe : elle n'envoie qu'une notification réelle, récente, et une seule fois.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const { id } = await req.json().catch(() => ({}));
  if (!Number.isInteger(id)) return new Response('id manquant', { status: 400 });

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: lignes } = await sb.rpc('prendre_notification_push', { p_id: id });
  const n = lignes?.[0];
  if (!n) return new Response('rien à envoyer');

  const { data: cfg } = await sb.from('config_push').select('sujet, cle_publique, cle_privee').eq('id', 1).single();
  if (!cfg?.cle_publique || !cfg?.cle_privee) return new Response('clés manquantes', { status: 500 });
  webpush.setVapidDetails(cfg.sujet, cfg.cle_publique, cfg.cle_privee);

  const { data: abos } = await sb.from('abonnements_push').select('id, endpoint, p256dh, auth').eq('user_id', n.user_id);
  const charge = JSON.stringify({ id: n.id, titre: n.titre, texte: n.texte, lien: n.lien });

  let envoyes = 0;
  await Promise.all((abos || []).map(async (a) => {
    try {
      await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, charge, { TTL: 86400, urgency: 'high' });
      envoyes += 1;
    } catch (e) {
      // Téléphone désabonné ou application désinstallée : on oublie cet abonnement
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from('abonnements_push').delete().eq('id', a.id);
    }
  }));
  return new Response(`envoyé à ${envoyes} appareil(s)`);
});
