// Service worker Yawilink : rend l'application installable et utilisable avec une connexion faible.
// - Pages : réseau d'abord, copie gardée en secours (hors ligne : dernière version vue, sinon /hors-ligne)
// - Fichiers du site (_next/static, icônes, polices) : cache d'abord
// - Supabase (données, photos privées) : jamais mis en cache ici
const VERSION = 'yawilink-v3';
const ESSENTIEL = ['/app', '/hors-ligne', '/icone-192.png', '/manifest.json'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ESSENTIEL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, cartes… : navigateur normal

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((rep) => {
        const copie = rep.clone();
        caches.open(VERSION).then((c) => c.put(req, copie));
        return rep;
      }).catch(() => caches.match(req).then((r) => r || caches.match('/hors-ligne')))
    );
    return;
  }

  if (url.pathname.startsWith('/_next/static/') || /\.(png|svg|jpg|jpeg|webp|woff2?|ico)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((r) => r || fetch(req).then((rep) => {
        const copie = rep.clone();
        caches.open(VERSION).then((c) => c.put(req, copie));
        return rep;
      }))
    );
  }
});

// Notifications reçues même quand l'application est fermée
self.addEventListener('push', (e) => {
  let n = {};
  try { n = e.data ? e.data.json() : {}; } catch { n = { texte: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(n.titre || 'Yawilink', {
    body: n.texte || '',
    icon: '/icone-192.png',
    badge: '/icone-192.png',
    tag: n.id ? `yawilink-${n.id}` : undefined,
    data: { lien: n.lien || '/app' },
  }));
});

// Toucher la notification : ouvrir la bonne page (ou reprendre l'onglet déjà ouvert)
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const lien = new URL((e.notification.data && e.notification.data.lien) || '/app', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
    const ouverte = fenetres.find((f) => f.url.startsWith(self.location.origin));
    if (ouverte) return ouverte.navigate(lien).then((f) => (f || ouverte).focus()).catch(() => ouverte.focus());
    return self.clients.openWindow(lien);
  }));
});
