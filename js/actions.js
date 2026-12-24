// Poser une tuile au toucher, boutons de la partie, partage.
let jPend = null;
$('board').addEventListener('click', e => {
  const c = e.target.closest('[data-k]'); if (!c) return;
  const g = games.get(curId); if (!g || !['mine', 'wait'].includes(state(g)) || xmode) return;
  const k = +c.dataset.k;
  const at = placed.findIndex(t => t.i === k);
  if (at >= 0) { sel = null; placed.splice(at, 1); render(); return }
  if (g.board[k] !== '.' || sel === null) return;
  const ch = rk[sel];
  if (ch === '?') { jPend = { i: k, r: sel }; $('jo').hidden = false; $('jl').querySelector('button').focus(); return }
  placed.push({ i: k, ch, j: false, r: sel }); sel = null; render();
});
$('jl').innerHTML = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => '<button data-l="' + l + '">' + l + '</button>').join('');
$('jl').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b || !jPend) return; placed.push({ i: jPend.i, ch: b.dataset.l, j: true, r: jPend.r }); jPend = null; sel = null; $('jo').hidden = true; render() });
$('joCancel').addEventListener('click', () => { jPend = null; $('jo').hidden = true });
$('rack').addEventListener('click', e => {
  const b = e.target.closest('[data-r]'); if (!b) return; const r = +b.dataset.r;
  if (xmode) { xsel.has(r) ? xsel.delete(r) : xsel.add(r); render(); return }
  if (placed.some(t => t.r === r)) return;
  if (sel === null) sel = r; else if (sel === r) sel = null; else { [rk[sel], rk[r]] = [rk[r], rk[sel]]; sel = null }
  render();
});
let cfGo = null;
function confirmBox(t, p, go){ $('cfT').textContent = t; $('cfP').textContent = p; cfGo = go; $('cf').hidden = false; $('cfYes').focus() }
$('cfNo').addEventListener('click', () => { $('cf').hidden = true; cfGo = null });
$('cfYes').addEventListener('click', () => { $('cf').hidden = true; const f = cfGo; cfGo = null; if (f) f() });
const leftAfter = () => { const used = new Set(placed.map(t => t.r)); return rk.filter((_, r) => !used.has(r)).join('') };
const sameState = (g, snap) => g.updated === snap.updated && JSON.stringify(g.racks) === JSON.stringify(snap.racks);

$('acts').addEventListener('click', e => act(e.target.closest('[data-a]')));
$('quit').addEventListener('click', e => act(e.currentTarget));
$('pend').addEventListener('click', e => act(e.target.closest('[data-a]')));
// Partage : feuille de partage du téléphone, sinon copie du lien.
const appUrl = () => location.origin + location.pathname;
async function shareLink(title, text, url){
  try { if (navigator.share) { await navigator.share({ title, text, url }); return } } catch (e) { if (e && e.name === 'AbortError') return }
  try { await navigator.clipboard.writeText(url); banner(L('Lien copié : ', "Link copied: ") + url, 5000) } catch (e) { prompt(L('Copie ce lien :', "Copy this link:"), url) }
}
$('shareApp').addEventListener('click', () => shareLink('Barbotine', TX('share', L('Barbotine, un jeu de lettres à deux autour de la poterie. Viens jouer avec moi !', "Barbotine, a pottery-themed word game for two. Come play with me!")), appUrl()));
$('shareGame').addEventListener('click', () => { const g = games.get(curId); if (!g) return; const o = 1 - idx(g); shareLink(L('Barbotine : notre partie', "Barbotine: our game"), L('Notre partie de Barbotine (', "Our Barbotine game (") + g.scores[idx(g)] + ' – ' + g.scores[o] + L('). Connecte-toi avec ton pseudo ', "). Sign in with your username ") + g.p[o] + L(' pour la retrouver.', " to find it."), appUrl() + '#p-' + curId) });
$('log').addEventListener('click', e => {
  const b = e.target.closest('[data-gt]'); const g = games.get(curId); if (!b || !g) return;
  const t = +b.dataset.gt; if (ghost && ghost.id === curId && ghost.t === t) return hideGhost();
  const en = (g.log || []).find(x => x.t === t && x.bm && x.bm.t); if (!en) return;
  const free = en.bm.t.filter(x => g.board[x.i] === '.');
  if (free.length < en.bm.t.length) banner(free.length ? L('Certaines cases de ce coup ont été prises depuis : seules les cases encore libres sont montrées.', "Some squares of this move have since been taken: only the free ones are shown.") : L('Les cases de ce coup ont toutes été prises depuis.', "All squares of this move have since been taken."), 4500);
  if (!free.length) return;
  showGhost(curId, free, 8000); ghost.t = t; render();
});
$('kiln').addEventListener('click', e => { const b = e.target.closest('[data-a="share"]'); const g = games.get(curId); if (!b || !g) return; b.disabled = true; shareBilan(g, idx(g)).catch(() => banner(L("Le bilan n'a pas pu être partagé.", "The summary couldn't be shared."))).finally(() => b.disabled = false) });
function act(b){
  if (!b || busy) return;
  const g = games.get(curId); if (!g) return;
  const i = idx(g), a = b.dataset.a, id = curId;
  if (a === 'shuffle') { if (!placed.length) { shuffle(rk); sel = null } render(); return }
  if (a === 'recall') { placed = []; sel = null; render(); return }
  if (a === 'xmode') { xmode = true; placed = []; sel = null; render(); return }
  if (a === 'xcancel') { xmode = false; xsel.clear(); render(); return }
  if (a === 'play' || a === 'contest') {
    const an = analyze(g, placed); if (an.err) return;
    if (a === 'play' && !an.ok) return;
    const tiles = placed.map(t => ({ i: t.i, ch: t.ch, j: t.j })), left = leftAfter(), base = g;
    let bm = null;
    const go0 = () => save(id, cur => {
      if (!sameState(base, cur) || cur.turn !== i || !live(cur) || cur.pending) { say(L('La partie a changé entre-temps, vérifie le plateau.', "The game changed in the meantime, check the board."), true); return null }
      const an2 = analyze(cur, placed);
      placed = []; sel = null;
      if (a === 'play') {
        const out = applyMove(cur, i, tiles, left, an2);
        const bmT = bm && !bm.partial ? bm.tiles.map(t => ({ i: t.i, ch: t.ch, j: t.j })) : null;
        if (bmT) out.log[out.log.length - 1].bm = { w: bm.w, p: Math.max(bm.pts, an2.pts), t: bmT };
        celeNext = { pts: an2.pts, full: an2.full, bon: an2.bon, bm: bmT ? { w: bm.w, p: bm.pts, t: bmT } : null, id };
        return out;
      }
      const o = structuredClone(cur); o.pending = { by: i, tiles, left, bad: an2.bad, pts: an2.pts }; o.updated = Date.now(); return o;
    });
    // Le meilleur coup possible est calculé avant d'enregistrer, avec le chevalet d'avant le coup.
    const go = () => { if (a !== 'play' || !dict) return go0(); say(TX('think', L('Le four chauffe…', "The kiln is heating up…"))); setTimeout(() => { try { bm = bestMove(base, rk.join(''), 2500) } catch (e) { bm = null } go0() }, 30) };
    if (a === 'contest') confirmBox(L('Contester ', "Challenge ") + an.bad.join(', ') + ' ?', g.p[1 - i] + L(' devra accepter ou refuser ce mot. S\'il est accepté, il vaudra ', " will have to accept or refuse this word. If accepted, it will score ") + an.pts + L(' points et restera valable pour toute la partie.', " points and stay valid for the whole game."), go);
    else go();
    return;
  }
  if (a === 'accept' || a === 'refuse') {
    save(id, cur => {
      const p = cur.pending; if (!p || p.by === i) return null;
      if (a === 'refuse') { const o = structuredClone(cur); o.pending = null; log(o, { by: p.by, k: 'refused', w: p.bad }); return o }
      const withExtra = Object.assign({}, cur, { extra: [...(cur.extra || []), ...p.bad] });
      const an = analyze(withExtra, p.tiles);
      if (an.err || !an.ok) return null;
      return applyMove(withExtra, p.by, p.tiles, p.left, an, p.bad);
    });
    return;
  }
  if (a === 'pass') { confirmBox(L('Passer ton tour ?', "Pass your turn?"), L('Après 6 tours sans points d\'affilée, la partie s\'arrête.', "After 6 scoreless turns in a row, the game ends."), () => save(id, cur => { if (cur.turn !== i || cur.pending || !live(cur)) return null; const o = structuredClone(cur); o.turn = 1 - i; log(o, { by: i, k: 'pass' }); zeroTurn(o); return o })); return }
  if (a === 'xgo') {
    const give = [...xsel].map(r => rk[r]).join(''), keep = rk.filter((_, r) => !xsel.has(r)).join(''), base = g;
    save(id, cur => {
      if (!sameState(base, cur) || cur.turn !== i || cur.pending || cur.bag.length < 7) return null;
      const o = structuredClone(cur);
      const draw = o.bag.slice(-give.length); o.bag = shuffle([...o.bag.slice(0, -give.length) + give]).join('');
      o.racks[i] = keep + draw; o.turn = 1 - i; log(o, { by: i, k: 'swap', n: give.length }); zeroTurn(o);
      xmode = false; xsel.clear(); return o;
    });
    return;
  }
  if (a === 'quit') { confirmBox(L('Abandonner cette partie ?', "Resign this game?"), g.p[1 - i] + (botLv(g.pk[1 - i]) ? L(' gagnera la partie.', ' will win the game.') : L(' sera déclarée gagnante.', " will be declared the winner.")), () => save(id, cur => { if (!live(cur)) return null; const o = structuredClone(cur); log(o, { by: i, k: 'quit' }); finish(o, L('Abandon de ', "Resignation by ") + o.p[i] + '.'); o.winner = 1 - i; return o })); return }
  if (a === 'rematch') { location.hash = ''; const lv = botLv(g.pk[1 - i]); if (lv) startBot(lv); else startGame(g.p[1 - i]); return }
}
