// Adversaire automatique : facile, moyen, difficile.
// Difficile joue le coup qui rapporte le plus. Moyen et facile visent une part des points de ce coup ;
// facile se limite en plus aux mots courts. Le bot ne connaît que son chevalet et le plateau.
const BOT_SHARE = { 1: .3, 2: .6 }, BOT_LEN = 5;
function botPick(moves, lv){
  if (!moves.length) return null;
  const top = moves.reduce((m, x) => x.pts > m.pts ? x : m);
  if (lv === 3) return top;
  let l = moves; if (lv === 1) { const c = moves.filter(x => x.len <= BOT_LEN); if (c.length) l = c }
  const aim = top.pts * BOT_SHARE[lv];
  return pick(l.slice().sort((x, y) => Math.abs(x.pts - aim) - Math.abs(y.pts - aim)).slice(0, 6));
}
const botToPlay = g => g.status === 'solo' && g.turn === 1;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Tour du bot : coup choisi, sinon échange des tuiles, sinon passe.
function botMove(g, m){
  const rack = g.racks[1];
  if (m) {
    const a = analyze(g, m.tiles); if (a.err || !a.ok) return null;
    const left = [...rack]; for (const t of m.tiles) left.splice(left.indexOf(t.j ? '?' : t.ch), 1);
    return applyMove(g, 1, m.tiles, left.join(''), a);
  }
  const o = structuredClone(g); o.turn = 0;
  if (o.bag.length >= 7) { const n = rack.length; o.racks[1] = o.bag.slice(-n); o.bag = shuffle([...o.bag.slice(0, -n) + rack]).join(''); log(o, { by: 1, k: 'swap', n }) }
  else log(o, { by: 1, k: 'pass' });
  zeroTurn(o); return o;
}
let botBusy = false, botWait = 0;
// Appelé à chaque affichage : fait jouer le bot dans la première partie qui l'attend (celle à l'écran d'abord).
async function botTurns(){
  if (botBusy || !db || !me || !loaded || Date.now() < botWait) return;
  const e = [...games].filter(x => botToPlay(x[1])).sort((x, y) => (y[0] === curId) - (x[0] === curId))[0]; if (!e) return;
  const [id, g] = e, who = meK, lv = botLv(g.pk[1]), t0 = Date.now();
  const back = () => { const c = curId && games.get(curId); if (c) setSize(c); else useLang(LANG) }; // réglages de la partie affichée
  setSize(g); const ready = !!dict; back(); if (!ready) return; // le chargement du dictionnaire relance l'affichage
  botBusy = true; let ok = false;
  try {
    const moves = [], it = searchMoves(g, g.racks[1], 6000, (a, pl) => moves.push({ pts: a.pts, len: a.ws[0].w.length, tiles: pl.slice() }));
    for (let done = false; !done;) { const t = performance.now(); try { while (!done && performance.now() - t < 14) done = it.next().done } finally { back() } if (!done) await sleep(0) }
    const m = botPick(moves, lv);
    await sleep(Math.max(0, 1500 - (Date.now() - t0)));
    while (busy || (curId === id && !$('cele').hidden && Date.now() - t0 < 9000)) await sleep(150);
    if (who !== meK) { ok = true; return }
    await save(id, cur => { if (!botToPlay(cur) || !sameState(g, cur)) return null; const o = botMove(cur, m); ok = !!o; return o });
    const now = games.get(id); ok = !now || !botToPlay(now) || now.updated !== g.updated;
    if (ok && curId === id) toc();
  } catch (err) {} finally {
    botBusy = false;
    if (!ok) { botWait = Date.now() + 8000; setTimeout(render, 8200) } else render();
  }
}
