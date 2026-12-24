// Service worker : le jeu s'ouvre tout de suite depuis l'appareil, même hors ligne, et se met à jour tout seul.
// VERSION est calculée à partir du contenu des fichiers : lancer « npm run build » avant chaque mise en ligne.
const VERSION = '39c1e2bad6';
const CORE = 'barbotine-core-' + VERSION, DICT = 'barbotine-dict', RUNTIME = 'barbotine-runtime';
const PRECACHE = ['css/app.css', 'css/themes.css', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/shortcut-list.png', 'icons/shortcut-new.png', 'index.html', 'js/access.js', 'js/actions.js', 'js/badges.js', 'js/bot.js', 'js/celebrate.js', 'js/chat.js', 'js/clean.js', 'js/config.js', 'js/core.js', 'js/daily.js', 'js/db.js', 'js/dict.js', 'js/drag.js', 'js/engine.js', 'js/fb.js', 'js/game.js', 'js/home.js', 'js/i18n.js', 'js/login.js', 'js/my-theme.js', 'js/new-game.js', 'js/push.js', 'js/pwa.js', 'js/router.js', 'js/search.js', 'js/sound.js', 'js/start.js', 'js/summary.js', 'js/themes.js', 'js/vase.js', 'manifest.webmanifest'];

// Tous les fichiers d'une version sont rangés ensemble : jamais d'ancien et de nouveau mélangés.
self.addEventListener('install', e => e.waitUntil(caches.open(CORE).then(c => c.addAll(PRECACHE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('barbotine-core-') && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

async function fromCore(req){
  const c = await caches.open(CORE);
  return (await c.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true })) || fetch(req);
}
// Cache d'abord, mis à jour en arrière-plan (dictionnaires, chargés seulement s'ils servent, et polices).
async function staleWhileRevalidate(req, name){
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r });
  if (hit) { net.catch(() => {}); return hit }
  return net;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) e.respondWith(/\/mots(-en)?\.txt$/.test(u.pathname) ? staleWhileRevalidate(req, DICT) : fromCore(req));
  else if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(staleWhileRevalidate(req, RUNTIME));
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
