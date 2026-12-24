// Passage des anciennes règles Firestore aux nouvelles, partie en cours comprise. À retirer avec l'ancien code (strict = false).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, login, home, play } from './site.mjs';
let S; before(async () => { S = await start('tests/e2e/old.rules') }); after(() => S.stop());

test('anciennes règles : tout marche ; puis nouvelles règles : un mot de passe, et la partie reprend', async () => {
  const a = await S.phone(), z = await S.phone();
  await login(a, 'Ana', 'secret1', true); await home(a); await login(z, 'Zoé', 'secret2', true); await home(z);
  assert.ok((await S.read('pseudos/ana')).pin);
  await a.click('#invNew'); await a.waitForSelector('#invOv:not([hidden])'); await z.goto(await a.inputValue('#invUrl'));
  await z.waitForSelector('#vGame:not([hidden])'); await a.waitForSelector('#vGame:not([hidden])');
  const mine = async () => { await Promise.race([a.waitForSelector('#gTitle.mine'), z.waitForSelector('#gTitle.mine')]); return (await a.locator('#gTitle.mine').count()) ? a : z };
  await play(await mine()); await a.reload(); await a.waitForSelector('#vGame:not([hidden])');
  const c = await S.phone(); await c.click('#modeBack'); await c.click('#pinChg'); await c.fill('#pseudo', 'Ana'); await c.fill('#pin', 'secret1'); await c.fill('#pin2', 'secret1b'); await c.click('#loginGo'); await home(c);
  await S.rules('firestore.rules');
  for (const [p, pw] of [[a, 'secret1b'], [z, 'secret2']]) { await p.reload(); await p.waitForSelector('#loginNote:not([hidden])'); await p.fill('#pin', pw); await p.click('#loginGo'); await home(p); await p.click('[data-id]'); await p.waitForSelector('#vGame:not([hidden])') }
  assert.equal((await S.read('pseudos/ana')).pin, undefined); assert.ok((await S.read('secrets/ana')).pin);
  await a.waitForFunction(() => games.get(curId).log.length === 1); await play(await mine()); await z.waitForFunction(() => games.get(curId).log.length === 2); assert.deepEqual(S.errors, []);
});
