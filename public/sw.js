// Service worker Yawilink : rend l'application installable et utilisable avec une connexion faible.
// - Pages : réseau d'abord, copie gardée en secours (hors ligne : dernière version vue, sinon /hors-ligne)
// - Fichiers du site (_next/static, icônes, polices) : cache d'abord
// - Supabase (données, photos privées) : jamais mis en cache ici
const VERSION = 'yawilink-v2';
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
