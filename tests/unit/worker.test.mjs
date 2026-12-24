// Serveur de notifications, avec de faux services Google et de vraies clés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto as wc } from 'node:crypto';
import worker from '../../push-worker.js';
const b64 = b => Buffer.from(b).toString('base64'), url = b => Buffer.from(b).toString('base64url'), ORIGIN = 'https://jumgx.github.io';
const rsa = await wc.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const ec = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), ua = await wc.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const env = { FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'x@test', private_key: '-----BEGIN PRIVATE KEY-----\n' + b64(await wc.subtle.exportKey('pkcs8', rsa.privateKey)) + '\n-----END PRIVATE KEY-----\n' }), VAPID_PRIVATE_JWK: JSON.stringify(await wc.subtle.exportKey('jwk', ec.privateKey)), VAPID_PUBLIC: url(await wc.subtle.exportKey('raw', ec.publicKey)) };
const sub = (host, n) => ({ endpoint: 'https://' + host + '/' + n, keys: { p256dh: url(pub), auth: url(new Uint8Array(16)) } }), pub = await wc.subtle.exportKey('raw', ua.publicKey);
const V = x => x === null ? { nullValue: null } : typeof x === 'number' ? { integerValue: String(x) } : typeof x === 'string' ? { stringValue: x } : Array.isArray(x) ? { arrayValue: { values: x.map(V) } } : { mapValue: { fields: F(x) } }, F = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, V(v)]));
const NAME = 'projects/barbotine/databases/(default)/documents/', H = 36e5;
const game = (o = {}) => ({ pk: ['ana', 'zoé'], p: ['Ana', 'Zoé'], turn: 0, status: 'active', pending: null, updated: Date.now(), log: [], ...o });
let docs, sent, writes;
globalThis.fetch = async (u, o = {}) => {
  const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  if (u.startsWith('https://oauth2')) { const [h, c, s] = o.body.get('assertion').split('.'); assert.ok(await wc.subtle.verify('RSASSA-PKCS1-v1_5', rsa.publicKey, Buffer.from(s, 'base64url'), Buffer.from(h + '.' + c))); return J({ access_token: 'admin', expires_in: 3600 }) }
  if (u.includes('accounts:lookup')) { const t = JSON.parse(o.body).idToken; return t.startsWith('ok-') ? J({ users: [{ localId: t.slice(3) }] }) : J({}, 400) }
  if (u.includes('firestore')) {
    assert.equal(o.headers.Authorization, 'Bearer admin');
    if (u.endsWith(':runQuery')) return J(Object.entries(docs).filter(([k]) => k.startsWith('games/')).map(([k, d]) => ({ document: { name: NAME + k, fields: F(d), updateTime: 't' } })));
    if (u.endsWith(':commit')) { writes.push(...JSON.parse(o.body).writes); return J({}) }
    const d = docs[u.split('/documents/')[1]]; return d ? J({ fields: F(d) }) : J({}, 404);
  }
  sent.push(u); return new Response('', { status: u.includes('mort') ? 410 : 201 });
};
const reset = g => { sent = []; writes = []; docs = { 'sessions/uA': { k: 'ana' }, 'sessions/uM': { k: 'mallory' }, 'games/g1': game(g), 'push/zo_C3_A9': { name: 'Zoé', subs: [sub('fcm.googleapis.com', 'z'), sub('web.push.apple.com', 'mort'), sub('pirate.example', 'x')] }, 'push/ana': { subs: [sub('fcm.googleapis.com', 'a')] } } };
const post = (b, origin = ORIGIN) => worker.fetch(new Request('https://w/', { method: 'POST', headers: { Origin: origin }, body: typeof b === 'string' ? b : JSON.stringify(b) }), env).then(r => r.status);

test('prévient l\'adversaire, et lui seul ; oublie les appareils disparus', async () => {
  reset(); assert.equal(await post({ token: 'ok-uA', game: 'g1', body: 'coucou', chat: true }), 200);
  assert.deepEqual(sent.sort(), ['https://fcm.googleapis.com/z', 'https://web.push.apple.com/mort']); assert.equal(writes.length, 1); assert.equal(writes[0].update.name, NAME + 'push/zo_C3_A9'); assert.equal(writes[0].update.fields.subs.arrayValue.values.length, 2);
});
test('refuse les inconnus, les autres sites et les demandes mal formées', async () => {
  reset(); assert.equal(await post({ token: 'ok-uM', game: 'g1', body: 'x' }), 403); assert.equal(await post({ token: 'faux', game: 'g1', body: 'x' }), 403); assert.equal(await post({ token: 'ok-uA', game: 'g2', body: 'x' }), 403);
  assert.equal(await post({ token: 'ok-uA', game: '../push/ana', body: 'x' }), 400); assert.equal(await post({ sub: sub('fcm.googleapis.com', 'z'), body: 'x' }), 400); assert.equal(await post('{'), 400); assert.equal(await post({ token: 'ok-uA', game: 'g1', body: 'x' }, 'https://autre.site'), 403); assert.deepEqual(sent, []);
});
test('chaque heure : rappel à 24 h, forfait à 72 h', async () => {
  const run = async g => { reset(g); let p; await worker.scheduled({}, env, { waitUntil: x => p = x }); await p };
  await run({ updated: Date.now() - 2 * H }); assert.equal(writes.length, 0);
  await run({ updated: Date.now() - 25 * H }); assert.deepEqual(writes[0].updateMask.fieldPaths, ['nudge']); assert.deepEqual(sent, ['https://fcm.googleapis.com/a']);
  await run({ updated: Date.now() - 73 * H }); assert.equal(writes[0].update.fields.winner.integerValue, '1'); assert.equal(writes[0].currentDocument.updateTime, 't'); assert.ok(sent.length >= 2);
});
