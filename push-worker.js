// Barbotine — serveur d'envoi des notifications (Cloudflare Worker, offre gratuite).
// À coller tel quel dans l'éditeur du Worker. Variables à définir dans Settings > Variables and Secrets :
//   VAPID_PRIVATE_JWK  (Secret)  : la clé privée fournie, au format JSON
//   VAPID_PUBLIC       (Text)    : la clé publique fournie
// Le Worker reçoit { sub, title, body, url, tag } depuis le jeu et envoie une notification Web Push chiffrée.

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

export default {
  async fetch(req, env){
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOWED_ORIGINS.includes(origin) || (env.ALLOW_LOCAL === '1' && /^http:\/\/localhost(:\d+)?$/.test(origin));
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: ok ? cors(origin) : {} });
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
