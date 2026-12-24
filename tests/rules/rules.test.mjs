// Règles Firestore, testées sur l'émulateur (npm run test:rules).
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { initializeTestEnvironment, assertFails as no, assertSucceeds as yes } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, updateDoc, writeBatch, collection, query, where, getDocs } from 'firebase/firestore';

const sha = s => createHash('sha256').update(s).digest('hex'), DAY = 864e5, SALT = 'a'.repeat(32);
const docId = k => encodeURIComponent(k).replace(/%/g, '_');
let env;
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-barbotine', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }) });
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const anon = uid => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const google = uid => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com' } }).firestore();
const admin = f => env.withSecurityRulesDisabled(c => f(c.firestore()));
const seed = docs => admin(async fs => { for (const p in docs) await setDoc(doc(fs, p), docs[p]) });
const batch = (fs, w) => { const b = writeBatch(fs); for (const p in w) b.set(doc(fs, p), w[p]); return b.commit() };
const sess = (k, proof) => ({ k, id: docId(k), t: 1, ...(proof ? { proof } : {}) });
const account = (k, name = k) => ({ ['pseudos/' + docId(k)]: { name, s: SALT }, ['secrets/' + docId(k)]: { pin: sha('ok-' + k) } });
// Deux joueuses connectées (ana, zoé) et une inconnue sans pseudo (eve).
const base = { ...account('ana', 'Ana'), ...account('zoé', 'Zoé'), ...account('mallory'), 'sessions/uA': sess('ana'), 'sessions/uZ': sess('zoé'), 'sessions/uM': sess('mallory') };
const game = (o = {}) => ({ lang: 'fr', p: ['Ana', 'Zoé'], pk: ['ana', 'zoé'], board: '.'.repeat(225), racks: ['ABCDEFG', 'ABCDEFG'], bag: 'AAAA', scores: [0, 0], turn: 0, status: 'active', zero: 0, pending: null, extra: [], log: [], last: [], created: Date.now(), updated: Date.now(), glaze: 3, ...o });

test('créer un pseudo : tout ou rien, et seulement avec sa preuve', async () => {
  const fs = anon('u1');
  await yes(batch(fs, { 'pseudos/lou': { name: 'Lou', s: SALT }, 'secrets/lou': { pin: sha('p') }, 'sessions/u1': sess('lou', 'p') }));
  await yes(setDoc(doc(fs, 'sessions/u1'), sess('lou')));
  await no(batch(anon('u2'), { 'pseudos/max': { name: 'Max', s: SALT }, 'secrets/max': { pin: sha('p') }, 'sessions/u2': sess('max', 'autre') }));
  await no(setDoc(doc(anon('u2'), 'pseudos/max'), { name: 'Max' }));
  await no(batch(anon('u2'), { 'pseudos/lou': { name: 'lou', s: SALT }, 'secrets/lou': { pin: sha('x') }, 'sessions/u2': sess('lou', 'x') }));
});
test('accents, espaces et signes : le pseudo et son identifiant doivent correspondre', async () => {
  let n = 0;
  for (const k of ['zoé', 'marie-lou', "l'as", 'éléonore d.', 'àáâãäåæçèéêë', 'ìíîïðñòóôõöø', 'ùúûüýþÿßœ x_y', 'a  b'.replace('  ', ' ')]) {
    const u = 'acc' + n++, id = docId(k);
    await yes(batch(anon(u), { ['pseudos/' + id]: { name: k, s: SALT }, ['secrets/' + id]: { pin: sha('p') }, ['sessions/' + u]: sess(k, 'p') }));
  }
  await seed(base);
  await no(batch(anon('u9'), { 'pseudos/zzz': { name: 'zzz', s: SALT }, 'secrets/zzz': { pin: sha('p') }, 'sessions/u9': { ...sess('ana', 'p'), id: 'zzz' } }));
  await no(batch(anon('u9'), { 'pseudos/zzz': { name: 'Ana', s: SALT }, 'secrets/zzz': { pin: sha('p') }, 'sessions/u9': sess('zzz', 'p') }));
  await no(batch(anon('u9'), { 'pseudos/a_20b': { name: 'a_20b', s: SALT }, 'secrets/a_20b': { pin: sha('p') }, 'sessions/u9': { ...sess('a b', 'p'), id: 'a_20b' } }));
});
test('se connecter : bon mot de passe oui, mauvais non, hachés illisibles', async () => {
  await seed(base);
  await yes(setDoc(doc(anon('n1'), 'sessions/n1'), sess('zoé', 'ok-zoé')));
  await no(setDoc(doc(anon('n2'), 'sessions/n2'), sess('zoé', 'faux')));
  await no(setDoc(doc(anon('n2'), 'sessions/n2'), sess('zoé')));
  await no(setDoc(doc(anon('n2'), 'sessions/n1'), sess('zoé', 'ok-zoé')));
  await no(getDoc(doc(anon('uA'), 'secrets/ana'))); await no(getDoc(doc(anon('n2'), 'sessions/uA')));
  await no(getDocs(collection(anon('uA'), 'pseudos'))); await no(getDocs(collection(anon('uA'), 'sessions')));
  await no(getDoc(doc(env.unauthenticatedContext().firestore(), 'pseudos/ana')));
  await no(setDoc(doc(anon('uA'), 'sessions/uA'), sess('zoé')));
});
test('changer de mot de passe : seulement avec le mot de passe actuel', async () => {
  await seed(base); const w = (u, p) => ({ 'pseudos/ana': { name: 'Ana', s: 'b'.repeat(32) }, 'secrets/ana': { pin: sha('neuf') }, ['sessions/' + u]: sess('ana', p) });
  await no(batch(anon('uM'), w('uM', 'neuf'))); await no(setDoc(doc(anon('uA'), 'secrets/ana'), { pin: sha('neuf') }));
  await no(setDoc(doc(anon('uM'), 'secrets/ana'), { pin: sha('neuf') })); await no(deleteDoc(doc(anon('uA'), 'pseudos/ana')));
  await yes(batch(anon('uA'), w('uA', 'ok-ana')));
  await yes(setDoc(doc(anon('n1'), 'sessions/n1'), sess('ana', 'neuf'))); await no(setDoc(doc(anon('n2'), 'sessions/n2'), sess('ana', 'ok-ana')));
});
test('anciens comptes : haché public déplacé à la première connexion', async () => {
  await seed({ 'pseudos/ana': { name: 'Ana', pin: sha('vieux'), s: SALT }, 'pseudos/lou': { name: 'Lou' } });
  const w = (u, p) => ({ 'pseudos/ana': { name: 'Ana', s: 'c'.repeat(32) }, 'secrets/ana': { pin: sha('neuf') }, ['sessions/' + u]: sess('ana', p) });
  await no(batch(anon('u1'), w('u1', 'neuf'))); await no(batch(anon('u1'), w('u1')));
  await yes(batch(anon('u1'), w('u1', 'vieux')));
  await yes(batch(anon('u2'), { 'pseudos/lou': { name: 'Lou', s: SALT }, 'secrets/lou': { pin: sha('p') }, 'sessions/u2': sess('lou', 'p') }));
  await no(batch(anon('u3'), { 'pseudos/lou': { name: 'Lou', s: SALT }, 'secrets/lou': { pin: sha('q') }, 'sessions/u3': sess('lou', 'q') }));
});
test('Google : créer, retrouver, relier ; jamais le compte de quelqu\'un d\'autre', async () => {
  await seed({ ...base, 'pseudos/gil': { name: 'Gil', google: 'g1' }, 'pseudos/old': { name: 'Old', google: 'g3', pin: sha('z'), s: SALT } });
  await yes(batch(google('g2'), { 'pseudos/lou': { name: 'Lou', google: 'g2' }, 'sessions/g2': sess('lou') }));
  await no(setDoc(doc(anon('g1'), 'sessions/g1'), sess('gil')));
  await yes(getDocs(query(collection(google('g1'), 'pseudos'), where('google', '==', 'g1')))); await no(getDocs(query(collection(google('g2'), 'pseudos'), where('google', '==', 'g1'))));
  await yes(setDoc(doc(google('g1'), 'sessions/g1'), sess('gil'))); await no(setDoc(doc(google('g5'), 'sessions/g5'), sess('gil')));
  await no(batch(google('g5'), { 'pseudos/ana': { name: 'Ana', s: SALT, google: 'g5' }, 'sessions/g5': sess('ana') }));
  await yes(batch(google('g5'), { 'pseudos/ana': { name: 'Ana', s: SALT, google: 'g5' }, 'sessions/g5': sess('ana', 'ok-ana') }));
  await no(batch(google('g6'), { 'pseudos/ana': { name: 'Ana', s: SALT, google: 'g6' }, 'sessions/g6': sess('ana', 'ok-ana') }));
  await yes(batch(google('g3'), { 'pseudos/old': { name: 'Old', google: 'g3', s: SALT }, 'secrets/old': { pin: sha('z') }, 'sessions/g3': sess('old') }));
});
test('parties : visibles et modifiables par les deux joueuses seulement', async () => {
  await seed({ ...base, 'games/g1': game() });
  for (const u of ['uA', 'uZ']) { const k = u === 'uA' ? 'ana' : 'zoé'; await yes(getDoc(doc(anon(u), 'games/g1'))); await yes(getDocs(query(collection(anon(u), 'games'), where('pk', 'array-contains', k)))) }
  await no(getDoc(doc(anon('uM'), 'games/g1'))); await no(getDocs(query(collection(anon('uM'), 'games'), where('pk', 'array-contains', 'ana')))); await no(getDocs(collection(anon('uA'), 'games')));
  await no(updateDoc(doc(anon('uM'), 'games/g1'), { status: 'over' })); await no(getDoc(doc(anon('neuf'), 'games/g1')));
  await yes(getDoc(doc(anon('uM'), 'games/absente')));
  await no(deleteDoc(doc(anon('uA'), 'games/g1')));
  await seed({ 'games/vieille': game({ updated: Date.now() - 32 * DAY }) }); await no(deleteDoc(doc(anon('uM'), 'games/vieille'))); await yes(deleteDoc(doc(anon('uA'), 'games/vieille')));
});
test('créer une partie : en son nom, à zéro', async () => {
  await seed(base); const g = game();
  await yes(setDoc(doc(anon('uA'), 'games/n1'), g)); await no(setDoc(doc(anon('uM'), 'games/n2'), g));
  await no(setDoc(doc(anon('uA'), 'games/n3'), { ...g, scores: [90, 0] })); await no(setDoc(doc(anon('uA'), 'games/n3'), { ...g, p: ['Zoé', 'Ana'] })); await no(setDoc(doc(anon('uA'), 'games/n3'), { ...g, status: 'over' }));
  await yes(setDoc(doc(anon('uA'), 'games/n4'), { ...g, status: 'solo', pk: ['ana', 'bot-adversaire-automatique-2'] })); await no(setDoc(doc(anon('uA'), 'games/n5'), { ...g, status: 'solo' }));
});
test('jouer : chacune son tour ; abandon, rappel et forfait', async () => {
  const start = o => seed({ ...base, 'games/g1': game(o) }), up = (u, d) => updateDoc(doc(anon(u), 'games/g1'), d), t = Date.now();
  await start(); await no(up('uZ', { turn: 1, scores: [0, 50] })); await no(up('uA', { pk: ['ana', 'mallory'] })); await no(up('uA', { board: '.'.repeat(169) })); await yes(up('uA', { turn: 1, scores: [12, 0], updated: t }));
  await start(); await yes(up('uZ', { status: 'over', winner: 0, why: 'Abandon', log: [{}], updated: t }));
  await start(); await no(up('uZ', { status: 'over', winner: 1, why: 'triche', updated: t }));
  await start({ pending: { by: 0, tiles: [], left: '', bad: ['ZUT'], pts: 9 } }); await no(up('uA', { pending: null, scores: [9, 0] })); await yes(up('uZ', { pending: null, turn: 1, scores: [9, 0], updated: t }));
  await start({ updated: t - 2 * DAY }); await yes(up('uZ', { nudge: { at: 1, n: 2 } })); await no(up('uZ', { status: 'over', winner: 1, pending: null }));
  await start({ updated: t - 3.1 * DAY }); await no(up('uZ', { status: 'over', winner: 1, pending: null, scores: [1, 0] })); await yes(up('uZ', { status: 'over', winner: 1, pending: null, updated: t }));
  await start({ status: 'over', winner: 0 }); await no(up('uA', { scores: [900, 0] }));
  await start({ status: 'solo', turn: 1, pk: ['ana', 'bot-adversaire-automatique-1'] }); await yes(up('uA', { turn: 0, scores: [0, 8] }));
});
test('invitation : ouverte à une seule personne, annulable', async () => {
  const open = () => seed({ ...base, 'games/i1': game({ status: 'open', p: ['Ana', '?'], pk: ['ana', 'invitation-par-lien-en-attente'] }) });
  const join = (u, k, n) => updateDoc(doc(anon(u), 'games/i1'), { status: 'active', pk: ['ana', k], p: ['Ana', n], updated: Date.now() });
  await open(); await yes(getDoc(doc(anon('neuf'), 'games/i1'))); await no(join('neuf', 'neuf', 'neuf')); await no(join('uM', 'zoé', 'Zoé')); await no(updateDoc(doc(anon('uM'), 'games/i1'), { status: 'active', pk: ['ana', 'mallory'], p: ['Ana', 'mallory'], scores: [0, 99] }));
  await yes(join('uZ', 'zoé', 'Zoé')); await no(join('uM', 'mallory', 'mallory'));
  await open(); await no(updateDoc(doc(anon('uM'), 'games/i1'), { status: 'void', updated: 0 })); await yes(updateDoc(doc(anon('uA'), 'games/i1'), { status: 'void', updated: 0 })); await yes(deleteDoc(doc(anon('uA'), 'games/i1')));
});
test('messages : privés, signés, courts', async () => {
  await seed({ ...base, 'games/g1': game() }); const m = { g: 'g1', pk: ['ana', 'zoé'], by: 'ana', n: 'Ana', t: Date.now(), txt: 'coucou' };
  await yes(setDoc(doc(anon('uA'), 'msgs/m1'), m)); await no(setDoc(doc(anon('uM'), 'msgs/m2'), m)); await no(setDoc(doc(anon('uZ'), 'msgs/m2'), m)); await no(setDoc(doc(anon('uM'), 'msgs/m2'), { ...m, by: 'mallory', pk: ['mallory', 'ana'] })); await no(setDoc(doc(anon('uA'), 'msgs/m2'), { ...m, txt: 'x'.repeat(501) }));
  await yes(getDocs(query(collection(anon('uZ'), 'msgs'), where('pk', 'array-contains', 'zoé')))); await no(getDocs(query(collection(anon('uM'), 'msgs'), where('pk', 'array-contains', 'zoé')))); await no(getDoc(doc(anon('uM'), 'msgs/m1')));
  await no(updateDoc(doc(anon('uA'), 'msgs/m1'), { txt: 'autre' })); await no(deleteDoc(doc(anon('uA'), 'msgs/m1')));
});
test('statistiques : copie fidèle de la partie, jamais effacées', async () => {
  await seed({ ...base, 'games/g1': game({ status: 'over', scores: [100, 80], winner: 0 }), 'games/g2': game() });
  const h = { pk: ['ana', 'zoé'], p: ['Ana', 'Zoé'], scores: [100, 80], winner: 0, ended: 1, best: [null, null], size: 15, seed: 'x', remontada: [false, false] };
  await yes(setDoc(doc(anon('uZ'), 'hist/g1'), h)); await yes(setDoc(doc(anon('uA'), 'hist/g1'), h)); await no(setDoc(doc(anon('uZ'), 'hist/g1'), { ...h, winner: 1 })); await no(setDoc(doc(anon('uA'), 'hist/g2'), h)); await no(setDoc(doc(anon('uM'), 'hist/g1'), h));
  await yes(getDocs(query(collection(anon('uA'), 'hist'), where('pk', 'array-contains', 'ana')))); await no(getDocs(query(collection(anon('uM'), 'hist'), where('pk', 'array-contains', 'ana')))); await no(deleteDoc(doc(anon('uA'), 'hist/g1')));
});
test('données d\'un pseudo : appareils, badges, coup préparé, défi', async () => {
  await seed(base); const zoe = docId('zoé');
  for (const [p, d] of [['push/', { name: 'Zoé', subs: [] }], ['badges/', { name: 'Zoé', got: {} }]]) { await yes(getDoc(doc(anon('uZ'), p + zoe))); await yes(setDoc(doc(anon('uZ'), p + zoe), d)); await no(getDoc(doc(anon('uA'), p + zoe))); await no(setDoc(doc(anon('uA'), p + zoe), d)); await no(getDocs(collection(anon('uA'), p.slice(0, -1)))) }
  const pr = { g: 'g1', by: 'zoé', pl: [], t: 1 }; await yes(getDoc(doc(anon('uZ'), 'prep/g1_' + zoe))); await yes(setDoc(doc(anon('uZ'), 'prep/g1_' + zoe), pr)); await no(getDoc(doc(anon('uA'), 'prep/g1_' + zoe))); await no(setDoc(doc(anon('uA'), 'prep/g1_' + zoe), { ...pr, by: 'ana' })); await yes(getDocs(query(collection(anon('uZ'), 'prep'), where('by', '==', 'zoé'))));
  const id = '2026-12-24_' + zoe, df = { day: '2026-12-24', k: 'zoé', n: 'Zoé', w: 'ARGILE', p: 12, t: Date.now() };
  await yes(getDoc(doc(anon('uZ'), 'defi/' + id))); await no(setDoc(doc(anon('uA'), 'defi/' + id), df)); await no(setDoc(doc(anon('uZ'), 'defi/' + id), { ...df, w: '<img>' })); await yes(setDoc(doc(anon('uZ'), 'defi/' + id), df)); await no(setDoc(doc(anon('uZ'), 'defi/' + id), { ...df, p: 99 }));
  await yes(getDocs(query(collection(anon('uA'), 'defi'), where('day', '==', '2026-12-24')))); await no(getDocs(collection(anon('neuf'), 'defi')));
});
