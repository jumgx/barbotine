// Notifications : quand l'appli est fermée (Web Push), en arrière-plan, et pastille sur l'icône.
const PUSH = window.BARBOTINE_PUSH || {};
let pushOn = false;
const pushKey = k => 'push/' + docId(k);
const keyBytes = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
async function pushSubscribe(){
  if (!PUSH.worker || !PUSH.vapid || !db || !me || !('serviceWorker' in navigator) || !window.Notification || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready; if (!reg.pushManager) return;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUSH.vapid) });
    const j = sub.toJSON(), ref = db.doc(pushKey(meK)), snap = await ref.get();
    const subs = ((snap.exists && snap.data().subs) || []).filter(x => x.endpoint !== j.endpoint);
    subs.unshift({ endpoint: j.endpoint, keys: j.keys, t: Date.now() });
    await ref.set({ name: me, subs: subs.slice(0, 5), updated: Date.now() });
    pushOn = true;
  } catch (e) { console.warn('push', e) }
}
// Prévient l'adversaire. Le serveur vérifie que le compte joue bien cette partie, puis retrouve lui-même les appareils à prévenir.
async function notifyPlayer(g, id, body, chat){
  const to = g.pk[1 - idx(g)];
  if (!PUSH.worker || !db || g.status === 'open' || botLv(to)) return;
  try {
    const r = await fetch(PUSH.worker, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: await db.token(), game: id, body, chat: !!chat }) });
    if (r.status === 400 && !strict) await notifyOld(to, id, body, chat);
  } catch (e) {}
}
// Ancien serveur (avec les anciennes règles) : à supprimer une fois push-worker.js mis à jour dans Cloudflare.
async function notifyOld(to, id, body, chat){
  const s = await db.doc(pushKey(to)).get(); if (!s.exists) return;
  const msg = { title: chat ? me : 'Barbotine', body, url: './#p-' + id, tag: (chat ? 'chat-' : 'turn-') + id };
  await Promise.all((s.data().subs || []).map(sub => fetch(PUSH.worker, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub, ...msg }) }).catch(() => {})));
}
function pushAfterSave(before, out, id){
  const i = idx(out), o = 1 - i;
  if (out.status === 'over' && before.status !== 'over') return notifyPlayer(out, id, L('Partie terminée contre ', "Game over against ") + me + ' : ' + out.scores[o] + ' – ' + out.scores[i]);
  if (out.status !== 'active') return;
  if (out.pending && !before.pending && out.pending.by === i) return notifyPlayer(out, id, me + L(' conteste un mot : à toi de juger', " challenges a word: your call"));
  if (!out.pending && out.turn === o && (before.turn !== o || before.pending)) return notifyPlayer(out, id, L("C'est ton tour contre ", "Your turn against ") + me);
}
function badge(){
  const n = [...games.values()].filter(g => { const s = state(g); return g.status !== 'solo' && (s === 'mine' || s === 'judge') }).length;
  document.title = n ? '(' + n + L(') Barbotine', ") Barbotine") : 'Barbotine';
  favDot(n > 0);
  if ('setAppBadge' in navigator) { try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}) } catch (e) {} }
  const b = $('badgeOn');
  if (b) b.hidden = !(window.Notification && Notification.permission === 'default' && (navigator.standalone === true || !/iPhone|iPad|iPod/.test(navigator.userAgent)));
}
let favBase = null, favOn = null;
function favDot(on){
  if (on === favOn) return; favOn = on;
  const l = $('fav'); if (!l) return;
  if (!on) { l.href = 'icons/favicon-32.png'; return }
  const draw = img => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32); x.fillStyle = '#e5322d'; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(24, 8, 7, 0, 7); x.fill(); x.stroke(); l.href = c.toDataURL() };
  if (favBase) draw(favBase); else { const i = new Image(); i.onload = () => { favBase = i; if (favOn) draw(i) }; i.src = 'icons/favicon-32.png' }
}
async function alertTurn(id, text){
  if (!document.hidden) { chime(); buzz([120, 60, 120]); return }
  if (pushOn) return; // la notification arrive déjà par le serveur
  if (!window.Notification || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return;
  try { const reg = await navigator.serviceWorker.ready; await reg.showNotification('Barbotine', { body: text, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: 'turn-' + id, renotify: true, vibrate: [200, 100, 200], data: { url: './#p-' + id } }) } catch (e) {}
}
