// Barbotine : serveur de notifications (Cloudflare Worker, offre gratuite). À coller tel quel dans l'éditeur du Worker.
// Variables à définir dans Settings > Variables and Secrets (détails : docs/INSTALLATION.md) :
//   FIREBASE_SERVICE_ACCOUNT (Secret) : le fichier JSON du compte de service Firebase, en entier
//   VAPID_PRIVATE_JWK        (Secret) : la clé privée des notifications, au format JSON
//   VAPID_PUBLIC             (Text)   : la clé publique des notifications (la même que dans js/config.js)
//
// 1. Le jeu envoie { token, game, body, chat } : le Worker vérifie le compte, vérifie qu'il joue cette partie,
//    puis prévient les appareils de l'autre personne. Personne d'autre ne peut faire envoyer de notification.
// 2. Chaque heure (Settings > Triggers > Cron Triggers : « 0 * * * * »), il relance la personne qui n'a pas joué
//    depuis 24 h puis 48 h, et déclare forfait au bout de 72 h.

const ALLOWED_ORIGIN = 'https://jumgx.github.io';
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

// ---------- accès à la base, avec le compte de service ----------
// Clé web publique du projet Firebase (la même que dans js/config.js).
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
  return { mapValue: { fields: toF(x) } };
}
const toF = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toV(v)]));
const docKey = k => encodeURIComponent(k).replace(/%/g, '_');

let access = { token: '', until: 0 }; // jeton Google, gardé en mémoire tant qu'il est valable
async function auth(env){
  if (Date.now() < access.until) return { Authorization: 'Bearer ' + access.token };
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT), iat = Math.floor(Date.now() / 1000), part = o => b64u(enc.encode(JSON.stringify(o)));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const claim = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 });
  const jwt = claim + '.' + b64u(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(claim)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  if (!r.ok) throw new Error('compte de service refusé ' + r.status);
  const t = await r.json(); access = { token: t.access_token, until: Date.now() + (t.expires_in - 300) * 1000 };
  return { Authorization: 'Bearer ' + access.token };
}
async function readDoc(env, path){
  const r = await fetch(FB_DOCS + '/' + path, { headers: await auth(env) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('lecture ' + r.status);
  return fromF((await r.json()).fields || {});
}
// Écrit seulement les champs donnés. updateTime : n'écrit que si le document n'a pas bougé depuis la lecture.
async function patchDoc(env, name, fields, updateTime){
  const write = { update: { name, fields: toF(fields) }, updateMask: { fieldPaths: Object.keys(fields) }, ...(updateTime ? { currentDocument: { updateTime } } : {}) };
  return (await fetch(FB_DOCS + ':commit', { method: 'POST', headers: { ...await auth(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [write] }) })).ok;
}

// ---------- envoi ----------
const goodHost = url => { try { const u = new URL(url); return u.protocol === 'https:' && PUSH_HOSTS.some(r => r.test(u.hostname)) } catch (e) { return false } };
async function sendPush(env, sub, msg){
  if (!sub || !sub.keys || !goodHost(sub.endpoint)) return 0;
  try {
    const payload = await encryptPayload(sub, JSON.stringify(msg));
    return (await fetch(sub.endpoint, { method: 'POST', body: payload, headers: {
      'Authorization': await vapidAuth(sub.endpoint, JSON.parse(env.VAPID_PRIVATE_JWK), env.VAPID_PUBLIC),
      'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', 'TTL': '86400', 'Urgency': 'high'
    } })).status;
  } catch (e) { return 0 }
}
// Prévient tous les appareils d'un pseudo et oublie ceux qui n'existent plus (404 ou 410).
async function notify(env, pk, game, body, title = 'Barbotine', tag = 'turn-'){
  const path = 'push/' + docKey(pk), d = await readDoc(env, path), subs = (d && d.subs || []).slice(0, 5);
  const status = await Promise.all(subs.map(sub => sendPush(env, sub, { title, body, url: './#p-' + game, tag: tag + game })));
  const keep = subs.filter((_, i) => status[i] !== 404 && status[i] !== 410);
  if (keep.length !== subs.length) await patchDoc(env, (FB_DOCS + '/' + path).split('/v1/')[1], { subs: keep });
}

// ---------- message demandé par le jeu ----------
async function fromGame(env, d){
  if (!d || typeof d.token !== 'string' || typeof d.game !== 'string' || !/^[a-z0-9]{1,60}$/.test(d.game) || typeof d.body !== 'string') return 400;
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: d.token }) });
  const uid = r.ok && ((await r.json()).users || [{}])[0].localId; if (!uid) return 403;
  const [session, g] = await Promise.all([readDoc(env, 'sessions/' + uid), readDoc(env, 'games/' + d.game)]);
  const i = session && g && Array.isArray(g.pk) ? g.pk.indexOf(session.k) : -1; if (i < 0) return 403;
  await notify(env, g.pk[1 - i], d.game, d.body.slice(0, 200), d.chat === true ? String(g.p[i]).slice(0, 40) : 'Barbotine', d.chat === true ? 'chat-' : 'turn-');
  return 200;
}

// ---------- tâche horaire : relances 24 h / 48 h, forfait 72 h ----------
async function idleRun(env){
  const q = await fetch(FB_DOCS + ':runQuery', { method: 'POST', headers: { ...await auth(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'games' }], where: { fieldFilter: { field: { fieldPath: 'status' }, op: 'EQUAL', value: { stringValue: 'active' } } } } }) });
  if (!q.ok) throw new Error('lecture des parties ' + q.status);
  const now = Date.now();
  for (const row of await q.json()) {
    if (!row.document) continue;
    const g = fromF(row.document.fields || {}), name = row.document.name, id = name.split('/').pop();
    const el = now - (g.updated || now), t = el >= 3 * DAY ? 3 : el >= 2 * DAY ? 2 : el >= DAY ? 1 : 0;
    const lvl = g.nudge && g.nudge.at === g.updated ? g.nudge.n : 0;
    if (t <= lvl || !Array.isArray(g.pk) || g.pk.length !== 2) continue;
    const w = g.pending ? 1 - g.pending.by : g.turn, o = 1 - w;
    const fields = t < 3 ? { nudge: { at: g.updated, n: t } } : {
      status: 'over', why: 'Forfait : ' + g.p[w] + " n'a pas joué pendant 72 h.", winner: o, pending: null,
      log: [...(g.log || []), { by: w, k: 'forfeit', t: now }].slice(-300), updated: now };
    if (!await patchDoc(env, name, fields, row.document.updateTime)) continue;
    if (t === 3) {
      await notify(env, g.pk[w], id, 'Partie perdue par forfait contre ' + g.p[o] + ' : 72 h sans jouer.');
      await notify(env, g.pk[o], id, g.p[w] + ' a déclaré forfait (72 h sans jouer) : tu gagnes la partie.');
    } else await notify(env, g.pk[w], id, t === 1 ? g.p[o] + " t'attend depuis 24 h. Forfait au bout de 72 h." : 'Dernier rappel : plus que 24 h pour jouer contre ' + g.p[o] + ', sinon forfait.');
  }
}

export default {
  async scheduled(ev, env, ctx){ ctx.waitUntil(idleRun(env).catch(e => console.log('relances :', e.message))) },
  async fetch(req, env){
    if (req.method === 'GET') return new Response('Barbotine push : en service' + (env.FIREBASE_SERVICE_ACCOUNT ? '' : ' (secret FIREBASE_SERVICE_ACCOUNT manquant)'));
    const ok = req.headers.get('Origin') === ALLOWED_ORIGIN;
    const headers = ok ? { 'Access-Control-Allow-Origin': ALLOWED_ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers });
    if (req.method !== 'POST' || !ok) return new Response('interdit', { status: 403, headers });
    let status; try { status = await fromGame(env, JSON.parse((await req.text()).slice(0, 8000))) } catch (e) { console.log('notification :', e.message); status = e instanceof SyntaxError ? 400 : 502 }
    return new Response(status === 200 ? 'ok' : 'refusé', { status, headers });
  }
};
