// Recherche de tous les coups permis (meilleur coup révélé après avoir joué, et bot).
function bestMove(g, rack, budget = 3000){
  let best = null, r; const it = searchMoves(g, rack, budget, (a, pl) => { if (!best || a.pts > best.pts) best = { pts: a.pts, ws: a.ws, w: a.ws[0].w, tiles: pl.slice() } });
  do r = it.next(); while (!r.done);
  if (best) best.partial = r.value;
  return best;
}
// Parcourt tous les coups permis et appelle found(analyse, tuiles). Rend la main après chaque case de départ,
// pour que le bot puisse chercher sans figer l'écran. Renvoie true si le temps de calcul (budget, en ms) a manqué.
function* searchMoves(g, rack, budget, found){
  setSize(g);
  let t0 = performance.now(), spent = 0;
  const n = N, b = g.board, extra = new Set((g.extra || []).map(w => w.toLowerCase()));
  const ok = w => inDict(w) || extra.has(w);
  const pre = new Map(), hasP = w => { let v = pre.get(w); if (v === undefined) { v = hasPrefix(w) || [...extra].some(x => x.startsWith(w)); pre.set(w, v) } return v };
  const emptyB = !/[^.]/.test(b);
  const cnt = {}; for (const c of rack) cnt[c] = (cnt[c] || 0) + 1;
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let stop = false;
  const anchor = k => { if (emptyB) return k === CTR; const r = Math.floor(k / n), c = k % n; return (r > 0 && b[k - n] !== '.') || (r < n - 1 && b[k + n] !== '.') || (c > 0 && b[k - 1] !== '.') || (c < n - 1 && b[k + 1] !== '.') };
  for (const horiz of [true, false]) {
    const cell = (line, pos) => horiz ? line * n + pos : pos * n + line;
    const xc = new Map();
    const crossOK = (line, pos, ch) => {
      const k = cell(line, pos), ck = k * 32 + ch.charCodeAt(0); let v = xc.get(ck); if (v !== undefined) return v;
      let up = '', l = line - 1; while (l >= 0 && b[cell(l, pos)] !== '.') { up = b[cell(l, pos)].toLowerCase() + up; l-- }
      let dn = ''; l = line + 1; while (l < n && b[cell(l, pos)] !== '.') { dn += b[cell(l, pos)].toLowerCase(); l++ }
      v = (!up && !dn) || ok(up + ch.toLowerCase() + dn); xc.set(ck, v); return v;
    };
    const pl = [];
    const dfs = (line, pos, word, touch) => {
      if (stop) return;
      if (pos < n && b[cell(line, pos)] !== '.') { const w2 = word + b[cell(line, pos)].toLowerCase(); if (hasP(w2)) dfs(line, pos + 1, w2, true); return }
      if (pl.length && word.length >= 2 && touch && ok(word)) {
        const a = analyze(g, pl.slice());
        if (a.ok && !a.err) found(a, pl);
      }
      if (pos >= n || pl.length >= rack.length) return;
      if (spent + performance.now() - t0 > budget) { stop = true; return }
      const k = cell(line, pos), t2 = touch || anchor(k);
      for (const c in cnt) {
        if (!cnt[c]) continue;
        for (const ch of c === '?' ? L : c) {
          if (!crossOK(line, pos, ch)) continue;
          const w2 = word + ch.toLowerCase(); if (!hasP(w2)) continue;
          cnt[c]--; pl.push({ i: k, ch, j: c === '?' }); dfs(line, pos + 1, w2, t2); pl.pop(); cnt[c]++;
        }
      }
    };
    for (let line = 0; line < n && !stop; line++) for (let st = 0; st < n && !stop; st++) {
      if (st > 0 && b[cell(line, st - 1)] !== '.') continue;
      // inutile de partir d'ici si aucune case d'accroche n'est atteignable
      let reach = false, e = 0; for (let p2 = st; p2 < n && e <= rack.length; p2++) { const k = cell(line, p2); if (b[k] !== '.') { reach = true; break } if (anchor(k)) { reach = true; break } e++ }
      if (reach) { dfs(line, st, '', false); spent += performance.now() - t0; yield; setSize(g); t0 = performance.now() }
    }
  }
  return stop;
}
