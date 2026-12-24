// Accueil : listes de parties et statistiques.
function renderHome(){
  useLang(LANG);
  const all = [...games.entries()].sort((a, b) => b[1].updated - a[1].updated);
  const grp = { mine: [], wait: [], over: [] };
  for (const e of all) { const s = state(e[1]); grp[s === 'judge' || s === 'mine' ? 'mine' : s === 'over' ? 'over' : 'wait'].push(e) }
  $('nMine').textContent = grp.mine.length;
  $('heroTxt').textContent = grp.mine.length ? (grp.mine.length > 1 ? grp.mine.length + L(" parties t'attendent", " games are waiting for you") : L("1 partie t'attend", "1 game is waiting for you")) : (all.length ? L("Aucune partie ne t'attend pour l'instant", "No game is waiting for you right now") : '');
  const row = ([id, g]) => {
    if (state(g) === 'open') return '<li><button class="game" data-id="' + esc(id) + '">' + avH('?') + '<span class="opp">' + L('Invitation par lien', "Link invitation") + '</span><span class="sc"></span><span class="st st1">' + L('Personne ne l\'a encore ouverte · renvoyer le lien', "Nobody has joined yet · resend the link") + '</span><span class="st" style="text-align:right">' + ago(g.updated) + '</span></button></li>';
    const i = idx(g), o = 1 - i, s = state(g);
    const st = { mine: L("À toi de jouer", "Your turn"), judge: g.p[o] + L(' conteste un mot : à toi de juger', " challenges a word: your call"), wait: L('Au tour de ', "Waiting for ") + g.p[o], waitjudge: g.p[o] + L(' juge ton mot contesté', " is judging your challenged word"),
      over: g.winner === -1 ? L('Égalité', "Draw") : (g.winner === i ? L('Gagnée', "Won") : L('Perdue', "Lost")) }[s];
    const nu = unread(id);
    return '<li><button class="game' + (s === 'mine' || s === 'judge' ? ' mine' : '') + '" data-id="' + esc(id) + '">' + avH(g.p[o]) + '<span class="opp">' + esc(g.p[o]) + (nu ? '<span class="dot chatdot" aria-label="' + nu + L(' message(s) non lu(s)">', " unread message(s)\">") + nu + '</span>' : '') + '</span><span class="sc">' + g.scores[i] + ' – ' + g.scores[o] + '</span><span class="st st1">' + esc(st) + '</span><span class="st" style="text-align:right">' + ago(g.updated) + '</span></button></li>';
  };
  const sec = (t, a, m) => a.length ? '<div class="sect' + (m ? ' mine' : '') + '">' + t.toUpperCase() + '</div><ul class="list">' + a.map(row).join('') + '</ul>' : '';
  setHTML($('lists'), (all.length ? '' : '<div class="sect">' + (loaded || !db ? L('Aucune partie pour l\'instant. Lance-en une !', "No games yet. Start one!") : L('Chargement des parties…', "Loading games…")) + '</div>') +
    sec(L("À toi de jouer", "Your turn"), grp.mine, 1));
  setHTML($('lists2'), sec(L('En attente', "Waiting"), grp.wait));
  setHTML($('lists3'), sec(L('Terminées', "Finished"), grp.over.slice(0, 20)));
  renderKnown(); renderDefi(); renderStats(); renderShelf(); renderGallery();
}
function renderStats(){
  const el = $('stats'), by = new Map();
  for (const [id, hh] of hist) {
    const i = hh.pk.indexOf(meK); if (i < 0) continue;
    const o = 1 - i, k = hh.pk[o];
    if (!by.has(k)) by.set(k, { name: hh.p[o], w: 0, l: 0, d: 0, best: null, top: [0, 0], n: 0 });
    const r = by.get(k); r.n++; r.name = hh.p[o];
    if (hh.winner === -1) r.d++; else if (hh.winner === i) r.w++; else r.l++;
    r.top = [Math.max(r.top[0], hh.scores[i]), Math.max(r.top[1], hh.scores[o])];
    (hh.best || []).forEach((b, q) => { if (b && (!r.best || b.p > r.best.p)) r.best = { ...b, me: q === i } });
  }
  if (!by.size) { el.hidden = true; return }
  el.hidden = false;
  el.innerHTML = L('<h2 style="font-size:18px">Statistiques</h2>', "<h2 style=\"font-size:18px\">Statistics</h2>") + [...by.values()].map(r => '<div class="pair"><div class="muted">' + esc(r.name) + ' · ' + r.n + L(' partie', " game") + (r.n > 1 ? 's' : '') + L(r.n > 1 ? ' terminées' : ' terminée', ' finished') + '</div>' +
    '<div class="rec"><span>' + r.w + '</span> – ' + r.l + (r.d ? ' <small class="muted">(' + r.d + L(' égalité', " draw") + (r.d > 1 ? 's' : '') + ')</small>' : '') + '</div>' +
    L('<div class="muted">Record de points : toi ', "<div class=\"muted\">Best score: you ") + r.top[0] + ', ' + esc(r.name) + ' ' + r.top[1] + '</div>' +
    (r.best ? L('<div class="muted">Meilleur coup : ', "<div class=\"muted\">Best move: ") + (r.best.me ? L('toi', "you") : esc(r.name)) + ', ' + wlink(r.best.w) + ', ' + r.best.p + L(' pts</div>', " pts</div>") : '') + '</div>').join('');
}
const openRow = e => { const b = e.target.closest('[data-id]'); if (!b) return; const g = games.get(b.dataset.id); if (g && g.status === 'open') showInvite(b.dataset.id); else location.hash = 'p-' + b.dataset.id };
$('lists').addEventListener('click', openRow);
$('lists2').addEventListener('click', openRow);
$('lists3').addEventListener('click', openRow);
