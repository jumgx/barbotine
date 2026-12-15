// Service worker de Barbotine : jeu disponible hors ligne, mises à jour automatiques.
// Changer VERSION à chaque mise en ligne qui touche aux fichiers précachés.
const VERSION = 'v4';
const CORE = 'barbotine-core-' + VERSION, RUNTIME = 'barbotine-runtime';
const PRECACHE = ['./', 'index.html', 'config.js', 'fb.js', 'mots.txt', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/shortcut-new.png', 'icons/shortcut-list.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CORE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('barbotine-core-') && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

// Réseau d'abord (pour avoir toujours la dernière version), cache si hors ligne.
async function networkFirst(req){
  const c = await caches.open(CORE);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r }
  catch (e) { return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('index.html') : Response.error()) }
}
// Cache d'abord (dictionnaire, icônes), mis à jour en arrière-plan.
async function staleWhileRevalidate(req, name){
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r }).catch(() => hit);
  return hit || net;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (/\/(mots\.txt|icons\/.*)$/.test(u.pathname)) e.respondWith(staleWhileRevalidate(req, CORE));
    else e.respondWith(networkFirst(req));
  } else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(staleWhileRevalidate(req, RUNTIME));
  }
  // Tout le reste (Firebase) passe directement par le réseau ; Firestore a son propre cache hors ligne.
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus() }
    return self.clients.openWindow(url);
  }));
});
