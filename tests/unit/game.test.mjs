// Règles du jeu, dictionnaire, recherche de coups et contrôle des données.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
const FILES = ['i18n', 'core', 'clean', 'dict', 'engine', 'search', 'bot'];
const plain = x => JSON.parse(JSON.stringify(x));
let T;
const wait = async t => { while (!t.ready()) await new Promise(r => setTimeout(r, 20)) };
before(async () => { T = load(FILES, 'analyze, applyMove, zeroTurn, newBag, bestMove, inDict, hasPrefix, cleanGame, cleanHist, cleanDefi, evText, docId, pickGlaze, botPick, forfeit, LAYS, useLang, ready: () => !!dict'); T.useLang('fr'); await wait(T) });
const game = (o = {}) => ({ lang: 'fr', p: ['Ana', 'Zoé'], pk: ['ana', 'zoé'], board: '.'.repeat(225), racks: ['ARGILES', 'TUILEST'], bag: 'AEIOUAEIOU', scores: [0, 0], turn: 0, status: 'active', zero: 0, pending: null, extra: [], log: [], last: [], created: 1, updated: 1, glaze: null, ...o });
const put = (w, i, d = 1) => [...w].map((ch, k) => ({ i: i + k * d, ch, j: false }));

test('dictionnaire : mots présents, absents, préfixes', () => {
  for (const w of ['argile', 'four', 'tour', 'vase', 'aa']) assert.ok(T.inDict(w), w);
  for (const w of ['qzrt', 'argil', '', 'zzzzzzzzzz']) assert.ok(!T.inDict(w), w);
  assert.ok(T.hasPrefix('argil')); assert.ok(!T.hasPrefix('zzzx'));
});
test('dictionnaire anglais', async () => { const E = load(FILES, 'inDict, useLang, ready: () => !!dict', 'en'); E.useLang('en'); await wait(E); assert.ok(E.inDict('clay')); assert.ok(!E.inDict('argile')) });
test('sac : 102 tuiles', () => { assert.equal(T.newBag(15, 'fr').length, 102); assert.equal(T.newBag(15, 'en').length, 102) });
test('premier mot : au centre, sans trou, sur une ligne', () => {
  const g = game();
  assert.ok(T.analyze(g, put('AIR', 0)).err); assert.ok(T.analyze(g, [...put('A', 112), ...put('R', 114)]).err); assert.ok(T.analyze(g, [...put('A', 112), ...put('R', 128)]).err);
  const a = T.analyze(g, put('AIR', 111)); assert.ok(a.ok); assert.equal(a.pts, 6); // 3 points, case centrale : mot double
});
test('7 tuiles : +40, four surprise : +10', () => {
  const g = game(), a = T.analyze(g, put('ARGILES', 109)), b = T.analyze({ ...g, glaze: 110 }, put('ARGILES', 109));
  assert.ok(a.full); assert.equal(b.pts - a.pts, 10); assert.ok(a.pts > 40);
});
test('mot inconnu refusé, accepté après contestation', () => { const g = game(); assert.deepEqual(plain(T.analyze(g, put('ZZ', 112)).bad), ['ZZ']); assert.ok(T.analyze({ ...g, extra: ['ZZ'] }, put('ZZ', 112)).ok) });
test('coup joué : score, tuiles piochées, tour suivant', () => {
  const g = game(), t = put('AIR', 111), o = T.applyMove(g, 0, t, 'GLES', T.analyze(g, t));
  assert.equal(o.scores[0], 6); assert.equal(o.turn, 1); assert.equal(o.racks[0].length, 7); assert.equal(o.bag.length, 7); assert.equal(g.scores[0], 0);
});
test('fin : plus de tuiles, six tours blancs, forfait', () => {
  const g = game({ bag: '', racks: ['AIR', 'KE'] }), t = put('AIR', 111), o = T.applyMove(g, 0, t, '', T.analyze(g, t));
  assert.equal(o.status, 'over'); assert.equal(o.winner, 0); assert.deepEqual(plain(o.scores), [17, -11]);
  const z = game({ zero: 5 }); T.zeroTurn(z); assert.equal(z.status, 'over');
  const f = game(); T.forfeit(f); assert.equal(f.winner, 1);
});
test('meilleur coup et bot', () => { const g = game(), m = T.bestMove(g, g.racks[0], 5000); assert.ok(m.pts >= T.analyze(g, put('ARGILES', 109)).pts); assert.equal(T.botPick([{ pts: 5, len: 3 }, { pts: 50, len: 7 }], 3).pts, 50) });
test('données piégées : rien ne passe dans la page', () => {
  const x = '<img src=x onerror=alert(1)>', g = T.cleanGame({ ...game(), scores: [x, 3], board: x.padEnd(225, '.'), racks: [x, null], log: [{ by: x, k: 'swap', n: x, p: x, t: x, w: [x], bm: { w: x, p: x, t: [{ i: x, ch: x }] } }], pending: { by: 1, tiles: [{ i: 3, ch: x }], bad: [x], pts: x } });
  assert.ok(!/[<>=]/.test(JSON.stringify(g))); assert.equal(g.board.length, 225); assert.equal(T.evText(g.log[0], g, 0, true).includes('<'), false);
  assert.ok(!/[<>=]/.test(JSON.stringify(T.cleanHist({ scores: [x, x], best: [{ w: x, p: x }, null] })) + JSON.stringify(T.cleanDefi({ w: x, p: x }))));
});
test('une vraie partie ressort intacte du contrôle', () => {
  const g0 = game(), t = [{ i: 111, ch: 'A', j: true }, ...put('IR', 112)], g = plain(T.applyMove({ ...g0, racks: ['?IRGLES', 'TUILEST'] }, 0, t, 'GLES', T.analyze(g0, t)));
  g.log[0].bm = { w: 'AIR', p: 9, t }; g.pending = { by: 0, tiles: t, left: 'GLES', bad: ['AIR'], pts: 4 }; g.nudge = { at: 5, n: 1 };
  assert.deepEqual(plain(T.cleanGame(g)), g);
  const old = plain(game()); delete old.glaze; delete old.lang; assert.deepEqual(plain(T.cleanGame(old)), old);
});
