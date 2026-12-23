// Service worker de Barbotine : jeu disponible hors ligne, mises à jour automatiques.
// Changer VERSION à chaque mise en ligne qui touche aux fichiers précachés.
const VERSION = 'v38';
const CORE = 'barbotine-core-' + VERSION, RUNTIME = 'barbotine-runtime';
const PRECACHE = ['./', 'index.html', 'config.js', 'fb.js', 'themes.js', 'themes.css', 'mots.txt', 'mots-en.txt', 'manifest.webmanifest',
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
// Notification envoyée par le serveur (Worker Cloudflare) quand l'appli est fermée.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (err) { d = { body: e.data ? e.data.text() : '' } }
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (self.navigator && self.navigator.setAppBadge && String(d.tag || '').startsWith('turn-')) self.navigator.setAppBadge().catch(() => {});
    // Appli au premier plan : le jeu joue déjà son carillon, inutile d'afficher une notification.
    if (cs.some(c => c.visibilityState === 'visible' && c.focused)) return;
    await self.registration.showNotification(d.title || 'Barbotine', { body: d.body || "C'est ton tour !", icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: d.tag || 'barbotine', renotify: true, vibrate: [200, 100, 200], data: { url: d.url || './' } });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus() }
    return self.clients.openWindow(url);
  }));
});
