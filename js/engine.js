// Règles du jeu : sac, analyse d'un coup, calcul des points, fin de partie. Aucun accès à la page ni à la base.
function shuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
function newBag(n, l){ const D = l === 'en' ? DIST_EN : n === 15 ? DIST15 : DIST13, a = []; for (const k in D) for (let i = 0; i < D[k]; i++) a.push(k); return shuffle(a).join('') }
const rackVal = s => [...s].reduce((t, c) => t + VAL[c], 0);
// ---------- move analysis ----------
function analyze(g, pl){
  setSize(g);
  if (!pl.length) return { err: '' };
  const b = g.board.split('');
  const nb = b.slice(); pl.forEach(t => nb[t.i] = t.j ? t.ch.toLowerCase() : t.ch);
  const rows = new Set(pl.map(t => Math.floor(t.i / N))), cols = new Set(pl.map(t => t.i % N));
  let dir = null;
  if (pl.length > 1) { if (rows.size === 1) dir = 1; else if (cols.size === 1) dir = N; else return { err: L('Les lettres doivent être sur une même ligne ou une même colonne.', "Letters must be in a single row or column.") } }
  const empty = b.every(x => x === '.');
  if (empty && !pl.some(t => t.i === CTR)) return { err: TX('centre', L('Le premier mot doit passer par le tour, au centre.', "The first word must cover the wheel in the centre.")) };
  if (dir) { const is = pl.map(t => t.i).sort((x, y) => x - y); for (let k = is[0]; k <= is[is.length - 1]; k += dir) if (nb[k] === '.') return { err: L('Il y a un trou dans ton mot.', "There is a gap in your word.") } }
  const fresh = new Set(pl.map(t => t.i));
  const span = (i, d) => {
    const same = (a, c) => d === N || Math.floor(a / N) === Math.floor(c / N);
    let s = i; while (s - d >= 0 && same(s, s - d) && nb[s - d] !== '.') s -= d;
    let e = i; while (e + d < N * N && same(e, e + d) && nb[e + d] !== '.') e += d;
    const out = []; for (let k = s; k <= e; k += d) out.push(k); return out;
  };
  const main = dir || (span(pl[0].i, 1).length > 1 ? 1 : N);
  const cross = main === 1 ? N : 1;
  const words = [];
  const mw = span(pl[0].i, main); if (mw.length > 1) words.push(mw);
  for (const t of pl) { const w = span(t.i, cross); if (w.length > 1) words.push(w) }
  if (!words.length) return { err: empty ? L('Un mot fait au moins 2 lettres.', "A word has at least 2 letters.") : L('Ton mot doit toucher une lettre déjà posée.', "Your word must touch a letter already on the board.") };
  if (!empty && !words.some(w => w.some(k => !fresh.has(k)))) return { err: L('Ton mot doit toucher une lettre déjà posée.', "Your word must touch a letter already on the board.") };
  let pts = 0; const ws = [];
  for (const w of words) {
    let s = 0, m = 1;
    for (const k of w) {
      const ch = nb[k]; let v = ch === ch.toLowerCase() ? 0 : VAL[ch];
      if (fresh.has(k)) { const bo = BONUS[k]; if (bo === 'L2') v *= 2; if (bo === 'L3') v *= 3; if (bo === 'M2') m *= 2; if (bo === 'M3') m *= 3 }
      s += v;
    }
    s *= m; pts += s;
    ws.push({ w: w.map(k => nb[k].toUpperCase()).join(''), p: s });
  }
  if (pl.length === 7) pts += 40;
  const bad = ws.filter(x => !isWord(g, x.w)).map(x => x.w);
  const bon = [];
  if (g.glaze != null && fresh.has(g.glaze)) { pts += GLAZE_PTS; bon.push('glaze') }
  return { ok: !bad.length, bad, ws, pts, nb: nb.join(''), full: pl.length === 7, bon };
}

// apply a move for player p (index) to a copy of g; tiles = [{i,ch,j}] ; rackLeft = string remaining in hand
function applyMove(g, p, tiles, rackLeft, a, extraWords){
  const o = structuredClone(g);
  let bag = o.bag, hand = rackLeft;
  const need = 7 - hand.length, draw = bag.slice(Math.max(0, bag.length - need));
  bag = bag.slice(0, bag.length - draw.length); hand += draw;
  o.board = a.nb; o.bag = bag; o.racks[p] = hand;
  o.scores[p] += a.pts; o.zero = 0; o.turn = 1 - p; o.pending = null;
  if (extraWords && extraWords.length) o.extra = [...new Set([...(o.extra || []), ...extraWords])];
  o.last = tiles.map(t => t.i);
  log(o, { by: p, k: 'play', w: a.ws.map(x => x.w), p: a.pts, full: a.full, ok: extraWords && extraWords.length ? extraWords : undefined, bon: a.bon && a.bon.length ? a.bon : undefined });
  if (o.glaze == null || (a.bon || []).includes('glaze') || o.board[o.glaze] !== '.') o.glaze = pickGlaze(o.board);
  if (!bag.length && !hand.length) {
    const q = 1 - p, v = rackVal(o.racks[q]);
    o.scores[p] += v; o.scores[q] -= v; finish(o, L('Plus de tuiles : ', "Out of tiles: ") + o.p[p] + L(' a tout posé.', " played every tile."));
  }
  return o;
}
function log(o, e){ e.t = Date.now(); o.log = [...(o.log || []), e].slice(-300); o.updated = e.t }
function finish(o, why){
  o.status = 'over'; o.why = why; o.pending = null;
  o.winner = o.scores[0] === o.scores[1] ? -1 : (o.scores[0] > o.scores[1] ? 0 : 1);
}
function zeroTurn(o){
  o.zero = (o.zero || 0) + 1;
  if (o.zero >= 6) { for (const q of [0, 1]) o.scores[q] -= rackVal(o.racks[q]); finish(o, L('6 tours sans points d\'affilée.', "6 scoreless turns in a row.")) }
}
// Sans jouer : rappels à 24 h et 48 h, forfait à 72 h.
const idleOf = g => g.pending ? 1 - g.pending.by : g.turn;
const nudgeLevel = g => g.nudge && g.nudge.at === g.updated ? g.nudge.n : 0;
const idleTarget = g => { const el = Date.now() - (g.updated || Date.now()); return el >= 3 * DAY ? 3 : el >= 2 * DAY ? 2 : el >= DAY ? 1 : 0 };
function forfeit(o){
  const w = idleOf(o);
  o.log = [...(o.log || []), { by: w, k: 'forfeit', t: Date.now() }].slice(-300);
  finish(o, L('Forfait : ', "Forfeit: ") + o.p[w] + L(" n'a pas joué pendant 72 h.", " didn't play for 72 h."));
  o.winner = 1 - w; o.updated = Date.now();
  return w;
}
function histOf(g){
  const best = [null, null];
  for (const e of g.log || []) if (e.k === 'play' && (!best[e.by] || e.p > best[e.by].p)) best[e.by] = { w: (e.w || [])[0] || '', p: e.p };
  return { pk: g.pk, p: g.p, scores: g.scores, winner: g.winner === undefined ? -1 : g.winner, ended: g.updated, best, size: Math.round(Math.sqrt(g.board.length)), seed: gameSeed(g), remontada: remontadaOf(g) };
}
const GLAZE_PTS = 10;
// Case du four surprise, tirée au hasard parmi les cases libres sans bonus.
function pickGlaze(board){
  const n = Math.round(Math.sqrt(board.length)), c = (n * n - 1) / 2, B = LAYS[n] || [];
  const free = []; for (let k = 0; k < board.length; k++) if (board[k] === '.' && k !== c && !B[k]) free.push(k);
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
// Générateur pseudo-aléatoire déterministe (même vase chez les deux joueuses).
function rng(seed){ let h = 1779033703 ^ seed.length; for (const ch of seed) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19 } let a = h >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const gameSeed = g => (g.log || []).filter(e => e.k === 'play').map(e => (e.w || []).join('')).join('-') + '|' + g.scores.join('-') + '|' + (g.created || '');
function remontadaOf(g){
  const s = [0, 0], r = [false, false];
  for (const e of g.log || []) { if (e.k === 'play') s[e.by] += e.p; for (const q of [0, 1]) if (s[1 - q] - s[q] >= 30) r[q] = true }
  return [r[0] && g.winner === 0, r[1] && g.winner === 1];
}
