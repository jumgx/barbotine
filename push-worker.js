// Barbotine — serveur d'envoi des notifications (Cloudflare Worker, offre gratuite).
// À coller tel quel dans l'éditeur du Worker. Variables à définir dans Settings > Variables and Secrets :
//   VAPID_PRIVATE_JWK  (Secret)  : la clé privée fournie, au format JSON
//   VAPID_PUBLIC       (Text)    : la clé publique fournie
// Le Worker reçoit { sub, title, body, url, tag } depuis le jeu et envoie une notification Web Push chiffrée.
// Chaque heure (Settings > Triggers > Cron Triggers : « 0 * * * * »), il relance la joueuse qui n'a pas joué
// depuis 24 h puis 48 h, et déclare forfait au bout de 72 h.

const ALLOWED_ORIGINS = ['https://jumgx.github.io'];
const PUSH_HOSTS = [/\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
const SUBJECT = 'https://jumgx.github.io/barbotine/';

const enc = new TextEncoder();
const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
const cat = (...a) => { const out = new Uint8Array(a.reduce((t, x) => t + x.length, 0)); let o = 0; for (const x of a) { out.set(x, o); o += x.length } return out };
async function hmac(key, data){ const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)) }

// Chiffrement du message (RFC 8291, aes128gcm).
export async function encryptPayload(sub, text){
  const uaPublic = unb64u(sub.keys.p256dh), authSecret = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const prkKey = await hmac(authSecret, ecdh);
  const ikm = await hmac(prkKey, cat(enc.encode('WebPush: info\0'), uaPublic, asPublic, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, enc.encode('Content-Encoding: aes128gcm\0\x01'))).slice(0, 16);
  const nonce = (await hmac(prk, enc.encode('Content-Encoding: nonce\0\x01'))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPublic.length]), asPublic, ct);
}

// Jeton VAPID (RFC 8292), signé ES256.
export async function vapidAuth(endpoint, privJwk, pub){
  const aud = new URL(endpoint).origin;
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + body));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + pub;
}

const cors = origin => ({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' });
const json = (o, status, origin) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

// ---------- tâche horaire : relances 24 h / 48 h, forfait 72 h ----------
// Clé web publique du projet Firebase (la même que dans config.js ; l'accès est contrôlé par firestore.rules).
const FB_KEY = 'AIzaSyA74A5y5X5t2usxh77tuPVMkeyAjMCMuBM', FB_DOCS = 'https://firestore.googleapis.com/v1/projects/barbotine/databases/(default)/documents';
const DAY = 864e5;
function fromV(v){
  if ('nullValue' in v) return null; if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue; if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromV);
  if ('mapValue' in v) return fromF(v.mapValue.fields || {}); return null;
}
const fromF = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromV(v)]));
function toV(x){
  if (x === null || x === undefined) return { nullValue: null };
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x };
  if (typeof x === 'string') return { stringValue: x };
  if (Array.isArray(x)) return { arrayValue: { values: x.map(toV) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(x).map(([k, v]) => [k, toV(v)])) } };
}
const docKey = k => encodeURIComponent(k).replace(/%/g, '_');
async function sendPush(env, sub, msg){
  try {
    const payload = await encryptPayload(sub, JSON.stringify(msg));
    const r = await fetch(sub.endpoint, { method: 'POST', body: payload, headers: {
      'Authorization': await vapidAuth(sub.endpoint, JSON.parse(env.VAPID_PRIVATE_JWK), env.VAPID_PUBLIC),
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': '86400', 'Urgency': 'high'
    } });
    return r.status;
  } catch (e) { return 0 }
}
async function notify(env, auth, pk, body, url){
  const r = await fetch(FB_DOCS + '/push/' + docKey(pk), { headers: auth }); if (!r.ok) return;
  const d = fromF((await r.json()).fields || {});
  for (const sub of d.subs || []) await sendPush(env, sub, { title: 'Barbotine', body, url, tag: 'turn-' + url.slice(5) });
}
async function idleRun(env){
  const si = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + FB_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
  if (!si.ok) throw new Error('connexion Firebase ' + si.status);
  const auth = { Authorization: 'Bearer ' + (await si.json()).idToken };
  const q = await fetch(FB_DOCS + ':runQuery', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'games' }], where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'active' } } } } }) });
  if (!q.ok) throw new Error('lecture des parties ' + q.status);
  const now = Date.now(), done = [];
  for (const row of await q.json()) {
    if (!row.document) continue;
    const g = fromF(row.document.fields || {}), name = row.document.name, id = name.split('/').pop();
    const el = now - (g.updated || now), t = el >= 3 * DAY ? 3 : el >= 2 * DAY ? 2 : el >= DAY ? 1 : 0;
    const lvl = g.nudge && g.nudge.at === g.updated ? g.nudge.n : 0;
    if (t <= lvl || !Array.isArray(g.pk) || g.pk.length !== 2) continue;
    const w = g.pending ? 1 - g.pending.by : g.turn, o = 1 - w, url = './#p-' + id;
    let fields;
    if (t === 3) {
      const log = [...(g.log || []), { by: w, k: 'forfeit', t: now }].slice(-300);
      fields = { status: 'over', why: 'Forfait : ' + g.p[w] + " n'a pas joué pendant 72 h.", winner: o, pending: null, log, updated: now };
    } else fields = { nudge: { at: g.updated, n: t } };
    // Précondition : la partie n'a pas bougé depuis la lecture (sinon on ne touche à rien).
    const u = await fetch(FB_DOCS + ':commit', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{
      update: { name, fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, toV(v)])) },
      updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: { updateTime: row.document.updateTime } }] }) });
    if (!u.ok) continue;
    if (t === 3) {
      await notify(env, auth, g.pk[w], 'Partie perdue par forfait contre ' + g.p[o] + ' : 72 h sans jouer.', url);
      await notify(env, auth, g.pk[o], g.p[w] + ' a déclaré forfait (72 h sans jouer) : tu gagnes la partie.', url);
    } else await notify(env, auth, g.pk[w], t === 1 ? g.p[o] + " t'attend depuis 24 h. Forfait au bout de 72 h." : 'Dernier rappel : plus que 24 h pour jouer contre ' + g.p[o] + ', sinon forfait.', url);
    done.push(id + ':' + t);
  }
  return done;
}

export default {
  async scheduled(ev, env, ctx){ ctx.waitUntil(idleRun(env).catch(e => console.log('relances :', e.message))) },
  async fetch(req, env){
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED_ORIGINS.includes(origin) || (env.ALLOW_LOCAL === '1' && /^http:\/\/localhost(:\d+)?$/.test(origin));
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
    if (req.method === 'GET' && new URL(req.url).searchParams.has('relances')) { try { return new Response('Relances : ' + ((await idleRun(env)).join(', ') || 'rien à faire'), { status: 200 }) } catch (e) { return new Response('Relances : erreur ' + e.message, { status: 500 }) } }
    if (req.method === 'GET') return new Response('Barbotine push : en service', { status: 200 });
    if (req.method !== 'POST' || !ok) return json({ error: 'interdit' }, 403, origin);
    let d; try { d = await req.json() } catch (e) { return json({ error: 'json' }, 400, origin) }
    const sub = d && d.sub;
    if (!sub || typeof sub.endpoint !== 'string' || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return json({ error: 'abonnement' }, 400, origin);
    let host; try { const u = new URL(sub.endpoint); if (u.protocol !== 'https:') throw 0; host = u.hostname } catch (e) { return json({ error: 'endpoint' }, 400, origin) }
    if (!PUSH_HOSTS.some(r => r.test(host))) return json({ error: 'service de notification inconnu' }, 400, origin);
    const msg = JSON.stringify({ title: String(d.title || 'Barbotine').slice(0, 60), body: String(d.body || '').slice(0, 200), url: String(d.url || './').slice(0, 100), tag: String(d.tag || 'barbotine').slice(0, 60) });
    const payload = await encryptPayload(sub, msg);
    const r = await fetch(sub.endpoint, { method: 'POST', body: payload, headers: {
      'Authorization': await vapidAuth(sub.endpoint, JSON.parse(env.VAPID_PRIVATE_JWK), env.VAPID_PUBLIC),
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': '86400', 'Urgency': 'high'
    } });
    // 404/410 : abonnement expiré, le jeu le retire.
    return json({ status: r.status, gone: r.status === 404 || r.status === 410 }, 200, origin);
  }
};
