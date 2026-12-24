// Sert le site en local, relié aux émulateurs Firebase, et ouvre des « téléphones » séparés.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc } from 'firebase/firestore';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

const PROJECT = 'demo-barbotine', TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', txt: 'text/plain', webmanifest: 'application/manifest+json' };
export const sha = s => createHash('sha256').update(s).digest('hex');
export async function start(rules = 'firestore.rules'){
  execFileSync(process.execPath, ['tools/build-firebase.mjs', '--test'], { stdio: 'pipe' });
  const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync(rules, 'utf8') } });
  await env.clearFirestore();
  const server = createServer(async (q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html';
    try {
      let b = await readFile(f === 'js/fb.js' ? 'tests/.tmp/fb.js' : f);
      if (f === 'index.html') b = String(b).replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:*");
      if (f === 'js/config.js') b = 'window.BARBOTINE_FIREBASE = { apiKey: "test", authDomain: "localhost", projectId: "' + PROJECT + '" };\n';
      r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] + ';charset=utf-8', 'Cache-Control': 'no-cache' }); r.end(b);
    } catch (e) { r.writeHead(404); r.end() }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/', browser = await chromium.launch();
  const errors = [];
  return {
    url, env, errors,
    // Un appareil neuf. store : ce que l'appareil a déjà en mémoire (localStorage).
    async phone(store = {}, { device = 'iPhone 13', sw = 'block' } = {}){
      const { defaultBrowserType, ...d } = devices[device] || { viewport: { width: 1280, height: 800 } };
      const c = await browser.newContext({ ...d, serviceWorkers: sw, locale: 'fr-FR' });
      await c.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await c.addInitScript(s => { if (!localStorage.getItem('pret')) { localStorage.setItem('pret', '1'); localStorage.setItem('barbotine.instLater', String(Date.now())); for (const k in s) localStorage.setItem(k, s[k]) } }, store);
      const p = await c.newPage(); p.setDefaultTimeout(9000);
      p.on('pageerror', e => errors.push(String(e))); p.on('dialog', d => { errors.push('dialogue : ' + d.message()); d.dismiss() });
      p.on('console', m => { if (/Content Security|Refused to/.test(m.text())) errors.push(m.text()) });
      await p.goto(url); return p;
    },
    seed: docs => env.withSecurityRulesDisabled(async c => { for (const k in docs) await setDoc(doc(c.firestore(), k), docs[k]) }),
    read: async path => { let d; await env.withSecurityRulesDisabled(async c => { d = (await getDoc(doc(c.firestore(), path))).data() }); return d },
    rules: f => fetch('http://127.0.0.1:8080/emulator/v1/projects/' + PROJECT + ':securityRules', { method: 'PUT', body: JSON.stringify({ rules: { files: [{ content: readFileSync(f, 'utf8') }] } }) }),
    async stop(){ await browser.close(); server.close(); await env.cleanup() }
  };
}
export async function login(p, name, pw, isNew){
  await p.click(isNew ? '#modeNew' : '#modeBack'); await p.fill('#pseudo', name); await p.fill('#pin', pw); await p.click('#loginGo');
}
export const home = p => p.waitForSelector('#vHome:not([hidden]) #newCard');
// Joue le meilleur coup, en touchant les vraies tuiles et les vraies cases.
export async function play(p){
  await p.waitForSelector('#gTitle.mine'); await p.waitForFunction(() => !!dict && !busy);
  const tiles = await p.evaluate(() => { const m = bestMove(games.get(curId), rk.join(''), 4000), left = rk.map((c, r) => [c, r]); return m.tiles.map(t => { const k = left.findIndex(x => x[0] === (t.j ? '?' : t.ch)); return { ...t, r: left.splice(k, 1)[0][1] } }) });
  for (const t of tiles) { await p.click(`#rack [data-r="${t.r}"]`); await p.click(`#board [data-k="${t.i}"]`); if (t.j) await p.click(`#jl [data-l="${t.ch}"]`) }
  await p.click('#acts [data-a="play"]'); await p.waitForFunction(() => !busy && !placed.length);
  await p.evaluate(() => { $('cele').hidden = true });
}
