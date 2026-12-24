// Parcours complets dans un vrai navigateur, avec les émulateurs Firebase (npm run test:e2e).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, login, home, play, sha } from './site.mjs';
let S; before(async () => { S = await start() }); after(() => S.stop());
const text = (p, s) => p.textContent(s), see = (p, s, re) => p.waitForFunction(([s, r]) => { const e = document.querySelector(s); return e && !e.closest('[hidden]') && new RegExp(r).test(e.textContent) }, [s, re]);

test('deux joueuses : invitation, coups, discussion, abandon, statistiques', async () => {
  const a = await S.phone(), z = await S.phone({}, { device: 'Pixel 7' });
  await login(a, 'Ana', 'secret1', true); await home(a);
  assert.deepEqual(Object.keys(await S.read('pseudos/ana')).sort(), ['name', 's']); assert.ok((await S.read('secrets/ana')).pin);
  await a.click('#invNew'); await a.waitForSelector('#invOv:not([hidden])'); const link = await a.inputValue('#invUrl');
  await z.goto(link); await see(z, '#invNote', 'Ana t\'invite'); await login(z, 'Zoé', 'secret2', true);
  await z.waitForSelector('#vGame:not([hidden])'); await a.waitForSelector('#vGame:not([hidden])');
  for (let n = 0; n < 4; n++) { const p = (await a.locator('#gTitle.mine').count()) ? a : z; await play(p); await (p === a ? z : a).waitForSelector('#gTitle.mine') }
  await a.waitForFunction(() => games.get(curId).log.length === 4); assert.equal(await a.evaluate(() => JSON.stringify(games.get(curId).scores)), await z.evaluate(() => JSON.stringify(games.get(curId).scores)));
  await a.fill('#chatIn', 'Bien joué <b>toi</b> !'); await a.press('#chatIn', 'Enter'); await see(z, '#chat', 'Bien joué <b>toi</b> !');
  await z.locator('#lastMv [data-em]').first().click().catch(() => {});
  const e = await S.phone(); await login(e, 'Eve', 'secret3', true); await home(e); await e.goto(link); await e.reload(); await see(e, '#banner', 'déjà été utilisée');
  await a.click('#quit'); await a.click('#cfYes'); await see(z, '#msg', 'Tu as gagné'); await see(a, '#msg', 'Zoé a gagné');
  await z.click('#back'); await see(z, '#stats', 'Ana · 1 partie terminée'); await see(z, '#known', 'Ana');
  await z.reload(); await home(z); await see(z, '#stats', 'Ana · 1 partie');
  await z.click('#known [data-opp]'); await z.click('#cfYes'); await z.waitForSelector('#vGame:not([hidden])');
  assert.ok((await S.read('badges/ana')).got.premier); assert.deepEqual(S.errors, []);
});
test('connexion : pseudo pris, mauvais mot de passe, changement, déconnexion', async () => {
  const p = await S.phone(); await login(p, 'Lou d.', 'abcdef', true); await home(p);
  const q = await S.phone(); await login(q, 'lou d.', 'zzzzzz', true); await see(q, '#loginErr', 'existe déjà');
  await login(q, 'Lou d.', 'zzzzzz'); await see(q, '#loginErr', 'incorrect'); await login(q, 'Personne', 'zzzzzz'); await see(q, '#loginErr', "n'existe pas");
  await login(q, 'Lou 🎉', 'zzzzzz', true); await see(q, '#loginErr', 'peut contenir');
  await q.click('#modeBack'); await q.click('#pinChg'); await q.fill('#pseudo', 'Lou d.'); await q.fill('#pin', 'abcdef'); await q.fill('#pin2', 'nouveau'); await q.click('#loginGo'); await home(q);
  await q.click('#who'); await q.waitForSelector('#vLogin:not([hidden])'); await q.reload(); await q.waitForSelector('#vLogin:not([hidden])');
  await login(q, 'Lou d.', 'abcdef'); await see(q, '#loginErr', 'incorrect'); await login(q, 'Lou d.', 'nouveau'); await home(q); assert.deepEqual(S.errors, []);
});
test('anciens comptes : mot de passe redemandé une fois, code à 4 chiffres remplacé, haché déplacé', async () => {
  await S.seed({ 'pseudos/mia': { name: 'Mia', pin: sha('barbotine|mia|1234') }, 'pseudos/zero': { name: 'Zero' }, 'hist/h1': { pk: ['mia', 'zero'], p: ['Mia', 'Zero'], scores: [120, 90], winner: 0, ended: 5, best: [{ w: 'ARGILE', p: 30 }, null], seed: 'x' } });
  const p = await S.phone({ 'barbotine.pseudo': 'Mia' }); await see(p, '#loginNote', 'retape ton mot de passe'); assert.equal(await p.inputValue('#pseudo'), 'Mia');
  await p.fill('#pin', '9999'); await p.click('#loginGo'); await see(p, '#loginErr', 'incorrect');
  await p.fill('#pin', '1234'); await p.click('#loginGo'); await see(p, '#loginErr', 'trop court'); await p.fill('#pin2', 'argile22'); await p.click('#loginGo'); await home(p); await see(p, '#stats', 'Zero · 1 partie');
  assert.equal((await S.read('pseudos/mia')).pin, undefined); assert.ok((await S.read('secrets/mia')).pin);
  await p.reload(); await home(p);
  const q = await S.phone(); await login(q, 'Mia', 'argile22'); await home(q);
  const r = await S.phone(); await login(r, 'Zero', 'premier1'); await home(r); assert.deepEqual(S.errors, []);
});
test('Google : nouveau pseudo, retour, pseudo existant relié', async () => {
  const cred = n => ({ sub: n, email: n + '@test.fr', email_verified: true }), g = async (p, n) => { await p.evaluate(c => { window.testGoogle = JSON.stringify(c) }, cred(n)); await p.waitForSelector('#gBox:not([hidden])'); await p.click('#gBtn') };
  const p = await S.phone(); await g(p, 'gil'); await see(p, '#gNote', 'Compte Google reconnu'); await p.click('#modeNew'); await p.fill('#pseudo', 'Gil'); await p.click('#loginGo'); await home(p); await p.reload(); await home(p);
  const q = await S.phone(); await g(q, 'gil'); await home(q); assert.match(await text(q, '#who'), /Gil/);
  const r = await S.phone(); await login(r, 'Rose', 'secret9', true); await home(r); await r.click('#who'); await g(r, 'rose'); await see(r, '#gNote', 'reconnu'); await r.click('#modeBack'); await r.fill('#pseudo', 'Rose'); await r.fill('#pin', 'secret9'); await r.click('#loginGo'); await home(r);
  assert.ok((await S.read('pseudos/rose')).google); const t = await S.phone(); await g(t, 'rose'); await home(t); assert.match(await text(t, '#who'), /Rose/); assert.deepEqual(S.errors, []);
});
test('bot, défi du jour, thème, anglais, ordinateur', async () => {
  const p = await S.phone({}, { device: 'ordinateur' }); await login(p, 'Bea', 'secret1', true); await home(p);
  await p.click('#bots [data-lv="1"]'); await p.click('#cfYes'); await p.waitForSelector('#vGame:not([hidden])'); for (let n = 0; n < 2; n++) { await play(p); await p.waitForFunction(k => games.get(curId).log.length > k && games.get(curId).turn === 0, n * 2, { timeout: 15000 }) }
  await p.click('#back'); await p.waitForSelector('#defi:not([hidden]) .dt'); const w = await p.evaluate(() => defiOf(defiDayKey()).best.w); await p.fill('#defiIn', w); await p.click('#defiForm .main'); await p.click('#cfYes'); await see(p, '#defi', 'Ton mot : ' + w);
  for (const t of ['poterie', 'chat', 'foot', 'basket', 'potager', 'nature', 'ski', 'noel']) { await p.click('#thLink'); await Promise.all([p.waitForEvent('load'), p.click(`[data-th="${t}"]`)]); await home(p); await p.waitForFunction(t => document.documentElement.dataset.theme === t && loaded, t) }
  await Promise.all([p.waitForEvent('load'), p.click('#flag')]); await home(p); await see(p, '#newCard', 'New game'); assert.deepEqual(S.errors, []);
});
test('partie piégée par un appareil malveillant : aucun code ne s\'exécute', async () => {
  const x = '<img src=x onerror="alert(1)">', p = await S.phone(); await login(p, 'Nina', 'secret1', true); await home(p);
  await S.seed({ 'games/mal': { lang: x, p: [x, x], pk: [x, 'nina'], board: '.'.repeat(225), racks: ['A', 'BCDEFGH'], bag: x, scores: [x, x], turn: 1, status: 'active', log: [{ by: 0, k: 'swap', n: x, t: 1 }, { by: 0, k: 'play', w: [x], p: x, t: 2, bm: { w: x, p: x, t: [{ i: 0, ch: x }] } }], last: [x], pending: { by: 0, tiles: [{ i: 5, ch: x }], bad: [x], pts: x }, updated: Date.now(), created: 1, glaze: x },
    'hist/mal2': { pk: [x, 'nina'], p: [x, x], scores: [x, x], winner: x, ended: x, best: [{ w: x, p: x }, { w: x, p: x }], seed: x }, 'msgs/mal3': { g: 'mal', pk: [x, 'nina'], by: x, n: x, t: 3, txt: x, react: 2 } });
  await p.waitForSelector('#lists [data-id="mal"], #lists2 [data-id="mal"]'); await p.click('[data-id="mal"]'); await p.waitForSelector('#vGame:not([hidden])'); await p.waitForTimeout(300);
  assert.equal(await p.locator('img[src="x"]').count(), 0); await p.click('#back'); await p.waitForTimeout(200); assert.equal(await p.locator('img[src="x"]').count(), 0); assert.deepEqual(S.errors, []);
});
test('hors ligne : le jeu s\'ouvre depuis l\'appareil', async () => {
  const p = await S.phone({}, { sw: 'allow' }); await login(p, 'Hugo', 'secret1', true); await home(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller && !!dict); await p.reload(); await home(p); await p.waitForFunction(() => !!dict);
  await p.context().setOffline(true); await p.reload(); await home(p); await p.waitForFunction(() => !!dict); await p.context().setOffline(false); assert.deepEqual(S.errors, []);
});
