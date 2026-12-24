// Écran de partie : chevalet, coup préparé, plateau, actions, historique et discussion.
function syncRack(g){
  const r = g.racks[idx(g)] || '';
  const same = a => [...a].sort().join('') === [...r].sort().join('');
  if (!same(rk)) {
    const kept = store.get('barbotine.rk.' + curId);
    rk = kept && same(kept) ? [...kept] : [...r]; placed = []; sel = null; xsel.clear();
  }
}
let plLoadedFor = null, plCount = -1, plSaved = { t: 0, k: '' };
// Coup préparé : gardé sur l'appareil et dans la base (collection prep/), pour le retrouver sur un autre appareil.
const plSig = pl => pl.map(t => t.i + t.ch + (t.j ? '*' : '')).sort().join(',');
const prepKey = id => 'prep/' + docId(id + '_' + meK);
function remapPl(pl){
  const used = new Set(), out = [];
  for (const t of pl) {
    const want = t.j ? '?' : t.ch; let r = -1;
    if (t.r != null && rk[t.r] === want && !used.has(t.r)) r = t.r; else r = rk.findIndex((c, q) => c === want && !used.has(q));
    if (r < 0) return null; used.add(r); out.push({ i: t.i, ch: t.ch, j: !!t.j, r });
  }
  return out;
}
let prepT = 0;
function pushPrep(id){
  if (!db) return; clearTimeout(prepT);
  const snap = { g: id, by: meK, pl: placed.map(t => ({ i: t.i, ch: t.ch, j: t.j })), t: plSaved.t };
  prepT = setTimeout(() => db.doc(prepKey(id)).set(snap).catch(() => {}), 1200);
}
async function pullPrep(id){
  if (!db) return;
  try {
    const snap = await db.doc(prepKey(id)).get(); if (!snap.exists || curId !== id) return;
    const d = snap.data(); if (!d || !Array.isArray(d.pl) || !(d.t > plSaved.t)) return;
    const g = games.get(id); if (!g) return;
    const pl = remapPl(d.pl.filter(t => g.board[t.i] === '.'));
    if (!pl) return;
    placed = pl; plSaved = { t: d.t, k: plSig(pl) }; plCount = pl.length;
    store.set('barbotine.pl.' + id, JSON.stringify({ t: d.t, pl: d.pl })); render();
    if (pl.length) banner(L('Coup préparé retrouvé depuis ton autre appareil.', "Prepared move restored from your other device."));
  } catch (e) {}
}
function renderGame(g){
  setSize(g);
  syncRack(g);
  const i = idx(g), o = 1 - i, s = state(g), solo = !!botLv(g.pk[1]);
  // Tuiles préparées : retrouvées après fermeture de l'appli, et renvoyées au chevalet si l'autre joueuse a pris la case.
  const plK = 'barbotine.pl.' + curId;
  if (plLoadedFor !== curId) {
    plLoadedFor = curId; plCount = -1;
    try { const sv = JSON.parse(store.get(plK) || 'null'); if (sv && Array.isArray(sv.pl)) { placed = remapPl(sv.pl) || []; plSaved = { t: sv.t || 0, k: plSig(placed) } } else plSaved = { t: 0, k: '' } } catch (e) { plSaved = { t: 0, k: '' } }
    if (s !== 'over') pullPrep(curId);
  }
  if (s === 'over') placed = [];
  const taken = placed.filter(t => g.board[t.i] !== '.');
  if (taken.length) { placed = placed.filter(t => g.board[t.i] === '.'); banner(g.p[o] + L(' a joué sur ', " played on ") + (taken.length > 1 ? L('des cases que tu préparais : tes tuiles sont revenues', "squares you were preparing: your tiles went back") : L('une case que tu préparais : ta tuile est revenue', "a square you were preparing: your tile went back")) + L(' sur le chevalet.', " to your rack.")) }
  if (plCount >= 0 && placed.length > plCount) toc();
  plCount = placed.length;
  if (plSig(placed) !== plSaved.k) { plSaved = { t: Date.now(), k: plSig(placed) }; store.set(plK, JSON.stringify({ t: plSaved.t, pl: placed.map(t => ({ i: t.i, ch: t.ch, j: t.j })) })); if (s !== 'over') pushPrep(curId) }
  const a = (s === 'mine' || s === 'wait') && placed.length ? analyze(g, placed) : null;
  const last = new Set(g.last || []), lgL = (g.log || []).filter(e => e.k === 'play').slice(-1)[0], theirs = !!(lgL && lgL.by !== idx(g));
  const lg0 = (g.log || [])[(g.log || []).length - 1];
  const seenK = 'barbotine.seen.' + curId;
  if (lg0 && lg0.by !== i && lg0.k === 'play' && store.get(seenK) !== String(lg0.t)) { store.set(seenK, String(lg0.t)); flashUntil = Date.now() + 2300 }
  const flash = Date.now() < flashUntil;
  if (flash) { clearTimeout(flashT); flashT = setTimeout(render, flashUntil - Date.now() + 50) }
  const v = { g, i, o, s, solo, a, last, theirs, flash, lg0 };
  drawHeader(v); drawLastMove(v); drawBoard(v); drawRack(); drawActions(v); drawMessage(v); drawEnd(v); drawPending(v); drawLog(v); drawChat();
}
// Scores et état du tour.
function drawHeader({ g, i, o, s }){
  setHTML($('players'), [i, o].map(k => '<div class="pl' + (g.status !== 'over' && g.turn === k ? ' on' : '') + (k === i ? ' me' : '') + '">' + avH(g.p[k]) + '<div><div class="n">' + (k === i ? L('Toi', "You") : esc(g.p[k])) + '</div><div class="s">' + g.scores[k] + '</div></div></div>').join(''));
  const tt = s === 'mine' ? L('À toi de jouer', "Your turn") : s === 'wait' ? L('Au tour de ', "Waiting for ") + g.p[o] : s === 'judge' ? L('À toi de décider', "Your decision") : s === 'waitjudge' ? L('Décision de ', "Waiting for decision: ") + g.p[o] : L('Partie terminée', "Game over");
  $('gTitle').textContent = tt; $('gTitle').className = s === 'mine' || s === 'judge' ? 'mine' : '';
  const dk = document.querySelector('.dock'); dk.classList.toggle('mine', s === 'mine'); dk.classList.toggle('wait', s !== 'mine');
}
// Bandeau du dernier coup : « Revoir » et réactions.
function drawLastMove({ g, i, solo, lg0, last }){
  setHTML($('lastMv'), lg0 ? '<span>' + (lg0.by === i ? L('Tu as joué', "You played") : '<b>' + esc(g.p[lg0.by]) + '</b>') + ' · ' + esc(evText(lg0, g, i)) + (lg0.k === 'play' ? ' · <b>' + lg0.p + L(' pts</b>', " pts</b>") : '') + '</span>' + (lg0.k === 'play' && last.size ? L('<button id="replay">Revoir</button>', "<button id=\"replay\">Replay</button>") : '') + (lg0.k === 'play' && lg0.by !== i && !solo ? '<span class="reacts">' + REACTS.map(em => '<button class="rc' + (msgs.some(m => m.g === curId && m.by === meK && m.react === lg0.t && m.txt === em) ? ' on' : '') + '" data-em="' + em + L('" aria-label="Réagir ', "\" aria-label=\"React ") + em + '">' + em + '</button>').join('') + '</span>' : '') + (lg0.k === 'play' && lg0.by === i ? msgs.filter(m => m.g === curId && m.react === lg0.t && m.by !== meK).map(m => '<span class="gotreact">' + esc(m.n) + L(' a réagi ', " reacted ") + esc(m.txt) + '</span>').join('') : '') : '');
}
// Plateau : cases, tuiles posées, tuiles préparées, meilleur coup, mot contesté, four surprise.
function drawBoard({ g, s, a, last, theirs, flash }){
  const pmap = new Map((g.pending ? g.pending.tiles : []).map(t => [t.i, t]));
  const pl = new Map((s === 'mine' || s === 'wait' ? placed : []).map(t => [t.i, t]));
  const endK = placed.length ? Math.max(...placed.map(t => t.i)) : -1;
  let h = '';
  for (let k = 0; k < N * N; k++) {
    const b = g.board[k], bo = BONUS[k];
    let inner = '';
    let ch = null, cls = '';
    if (b !== '.') { ch = b; cls = last.has(k) ? ' last' + (theirs ? ' theirs' : '') + (flash ? ' flash' : '') : '' }
    else if (pl.has(k)) { const t = pl.get(k); ch = t.j ? t.ch.toLowerCase() : t.ch; cls = ' new' + (a && a.ok ? ' ok' : '') }
    else if (ghost && ghost.id === curId && ghost.tiles.has(k)) { const t = ghost.tiles.get(k); ch = t.j ? t.ch.toLowerCase() : t.ch; cls = ' bmg' }
    else if (pmap.has(k)) { const t = pmap.get(k); ch = t.j ? t.ch.toLowerCase() : t.ch; cls = ' pend' }
    if (ch) { const j = ch === ch.toLowerCase(); inner = '<span class="t' + cls + (j ? ' j' : '') + '">' + ch.toUpperCase() + (j ? '' : '<sub>' + VAL[ch] + '</sub>') + '</span>' }
    else if (k === CTR) inner = TH ? TH.ctr : '<svg width="62%" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/></svg>';
    else if (bo) inner = BLAB[bo];
    if (k === endK && a && a.ws) inner += '<span class="pts' + (a.ok ? '' : ' no') + '">' + (a.ok ? '' : '? ') + a.pts + '</span>';
    if (k === g.glaze && live(g) && b === '.' && !pl.has(k)) inner += '<span class="glz" aria-hidden="true">' + (TH ? TH.sur : '✦') + '</span>';
    h += '<button class="c ' + bo + (k === CTR ? ' ctr' : '') + (k === g.glaze && live(g) && b === '.' ? ' glazed' : '') + (pl.has(k) ? ' mv' : '') + '" data-k="' + k + '" aria-label="' + (bo ? BNAME[bo] : 'case') + (k === CTR ? L(', centre', ", centre") : '') + '">' + inner + '</button>';
  }
  const bd = $('board'); setHTML(bd, h); bd.style.setProperty('--n', N); bd.style.setProperty('--k', 13 / N);
}
function drawRack(){
  if (rk.length) store.set('barbotine.rk.' + curId, rk.join(''));
  const used = new Set(placed.map(t => t.r));
  $('rack').innerHTML = rk.map((c, r) => '<button class="rt' + (used.has(r) ? ' used' : '') + (sel === r ? ' sel' : '') + (xsel.has(r) ? ' x' : '') + '" data-r="' + r + L('" aria-label="Tuile ', "\" aria-label=\"Tile ") + (c === '?' ? L('blanche', 'blank') : c) + '">' + (c === '?' ? '' : c + '<sub>' + VAL[c] + '</sub>') + '</button>').join('');
}
// Boutons sous le chevalet.
function drawActions({ g, s, a, solo }){
  let acts = '';
  if (s === 'mine') {
    if (xmode) acts = L('<button data-a="xcancel">Annuler</button><button class="main" data-a="xgo"', "<button data-a=\"xcancel\">Cancel</button><button class=\"main\" data-a=\"xgo\"") + (xsel.size ? '' : ' disabled') + L('>Échanger ', ">Swap ") + (xsel.size || '') + '</button>';
    else if (placed.length) {
      acts = L('<button data-a="recall">Reprendre</button>', "<button data-a=\"recall\">Take back</button>");
      if (a && a.ok) acts += L('<button class="main" data-a="play">Valider · ', "<button class=\"main\" data-a=\"play\">Play · ") + a.pts + L(' pts</button>', " pts</button>");
      else if (a && a.bad && a.bad.length && !solo) acts += L('<button class="main" data-a="contest">Contester</button>', "<button class=\"main\" data-a=\"contest\">Challenge</button>");
    } else acts = L('<button data-a="shuffle">Mélanger</button><button data-a="xmode"', "<button data-a=\"shuffle\">Shuffle</button><button data-a=\"xmode\"") + (g.bag.length >= 7 ? '' : ' disabled') + L('>Échanger</button><button data-a="pass">Passer</button>', ">Swap</button><button data-a=\"pass\">Pass</button>");
  } else if (s === 'over') acts = L('<button class="main" data-a="rematch">Revanche</button>', "<button class=\"main\" data-a=\"rematch\">Rematch</button>");
  else if (s === 'wait' && placed.length) acts = L('<button data-a="recall">Reprendre</button><button class="main" disabled>Valider à ton tour</button>', "<button data-a=\"recall\">Take back</button><button class=\"main\" disabled>Play on your turn</button>");
  else acts = L('<button data-a="shuffle">Mélanger</button>', "<button data-a=\"shuffle\">Shuffle</button>");
  setHTML($('acts'), acts);
}
// Phrase d'aide ou d'erreur sous le chevalet.
function drawMessage({ g, i, o, s, a, solo }){
  if (busy) return;
  if (s === 'mine') {
    if (!dict) say(L('Chargement du dictionnaire…', "Loading the dictionary…"));
    else if (xmode) say(L('Touche les tuiles à remettre dans le sac.', "Tap the tiles to put back in the bag."));
    else if (!placed.length) { const left = Math.ceil((3 * DAY - (Date.now() - (g.updated || Date.now()))) / 3600000); say(sel !== null ? L('Touche une case du plateau.', "Tap a square on the board.") : left <= 48 && !solo ? L("C'est ton tour. Attention : forfait dans ", "Your turn. Careful: forfeit in ") + Math.max(left, 1) + L(' h si tu ne joues pas.', " h if you don't play.") : L("C'est ton tour : touche une tuile puis une case.", "Your turn: tap a tile, then a square."), sel === null && left <= 48 && !solo) }
    else if (a.err) say(a.err, true);
    else if (!a.ok) say(L('Pas dans le dictionnaire : ', "Not in the dictionary: ") + a.bad.join(', ') + (solo ? '.' : L('. Tu peux contester.', ". You can challenge.")), true);
    else say(a.ws.map(x => x.w + ' ' + x.p).join(' · ') + (a.full ? TX('fullMsg', L(' · fournée complète +40', " · full kiln +40")) : '') + ((a.bon || []).includes('glaze') ? L(' · four surprise +', " · surprise kiln +") + GLAZE_PTS : ''));
  } else if (s === 'wait') {
    if (!placed.length) say(solo ? g.p[o] + L(' réfléchit…', " is thinking…") : L('Au tour de ', "Waiting for ") + g.p[o] + L('. En attendant, tu peux préparer ton mot sur le plateau.', ". Meanwhile, you can prepare your word on the board."));
    else if (!dict || !a) say(L('Coup préparé.', "Move prepared."));
    else if (a.err) say(a.err, true);
    else say((a.ok ? L('Coup préparé : ', "Prepared move: ") + a.ws.map(x => x.w + ' ' + x.p).join(' · ') : L('Pas dans le dictionnaire : ', "Not in the dictionary: ") + a.bad.join(', ')) + L('. Tu pourras valider quand ce sera ton tour.', ". You can play it on your turn."), !a.ok);
  }
  else if (s === 'waitjudge') say(g.p[o] + L(' doit accepter ou refuser ton mot contesté.', " must accept or refuse your challenged word."));
  else if (s === 'judge') say(g.p[o] + L(' conteste un mot : décide au-dessus du plateau.', " challenges a word: decide above the board."));
  else if (s === 'over') say((g.winner === -1 ? L('Égalité ! ', "Draw! ") : g.winner === i ? L('Tu as gagné ! ', "You won! ") : g.p[o] + L(' a gagné. ', " won. ")) + (g.why || ''));
}
// Fin de partie : objet unique et bilan.
function drawEnd({ g, i, s }){
  const kl = $('kiln');
  if (s === 'over') { const sd = (hist.get(curId) && hist.get(curId).seed) || gameSeed(g); const kh = '<div class="kiln">' + vaseSVG(sd, 96) + '<div><div class="muted" style="font-size:13px">' + TX('outK', L('Sortie du four', 'Fresh from the kiln')) + '</div><h2 style="font-size:20px;margin:2px 0 4px">' + esc(vaseName(sd)) + '</h2><p class="muted" style="margin:0">' + TX('outP', L('La pièce unique de cette partie, façonnée par les mots joués. Elle rejoint la galerie de l\'accueil.', "This game's one-of-a-kind piece, shaped by your words. It joins the gallery on the home screen.")) + '</p></div></div>' + jokeHTML(sd) + bilanHTML(g, i); setHTML(kl, kh); kl.hidden = false } else kl.hidden = true;
}
// Mot contesté en attente de décision.
function drawPending({ g, s }){
  const pc = $('pend');
  const pend = g.pending;
  if (pend) {
    pc.hidden = false;
    pc.innerHTML = L('<h2 style="font-size:18px">Mot contesté</h2><p>', "<h2 style=\"font-size:18px\">Challenged word</h2><p>") + esc(g.p[pend.by]) + L(' propose <b>', " proposes <b>") + pend.bad.map(esc).join(', ') + L('</b>, absent du dictionnaire, pour ', "</b>, not in the dictionary, for ") + pend.pts + L(' points.</p>', " points.</p>") +
      (s === 'judge' ? L('<div class="row"><button data-a="refuse" style="flex:1">Refuser</button><button class="main" data-a="accept" style="flex:1">Accepter</button></div>', "<div class=\"row\"><button data-a=\"refuse\" style=\"flex:1\">Refuse</button><button class=\"main\" data-a=\"accept\" style=\"flex:1\">Accept</button></div>") : L('<p class="muted">En attente de la décision de ', "<p class=\"muted\">Waiting for the decision of ") + esc(g.p[1 - pend.by]) + '.</p>');
  } else pc.hidden = true;
}
// Sac, coups joués, tous les mots.
function drawLog({ g, i, o, s }){
  $('bagInfo').textContent = L('Sac : ', "Bag: ") + g.bag.length + L(' tuile', " tile") + (g.bag.length > 1 ? 's' : '') + ' · ' + g.p[o] + L(' a ', ' has ') + g.racks[o].length + L(' tuiles', " tiles");
  const lg = (g.log || []).slice().reverse().slice(0, 60);
  setHTML($('log'), lg.length ? lg.map(e => {
    const who = e.by === i ? L('Toi', "You") : g.p[e.by];
    const bmT = e.k === 'play' && e.bm && (e.by === i || s === 'over') ? (e.p >= e.bm.p ? L('<small class="bm top">meilleur coup possible ✓</small>', "<small class=\"bm top\">best possible move ✓</small>") : L('<small class="bm">meilleur possible : ', "<small class=\"bm\">best possible: ") + wlink(e.bm.w) + ' · ' + e.bm.p + L(' pts', " pts") + (e.bm.t ? ' <button class="bmv" data-gt="' + e.t + '">' + (ghost && ghost.id === curId && ghost.t === e.t ? L('Retirer', "Hide") : L('Voir sur le plateau', "Show on board")) + '</button>' : '') + '</small>') : '';
    return '<li><span>' + esc(who) + ' · ' + evText(e, g, i, true) + bmT + '</span><b>' + (e.k === 'play' ? e.p : '') + '</b></li>';
  }).join('') : L('<li class="muted">Aucun coup pour l\'instant.</li>', "<li class=\"muted\">No moves yet.</li>"));
  // historique des mots, avec lien vers la définition
  const wl = []; for (const e of g.log || []) if (e.k === 'play') for (const w of e.w || []) wl.push([w, e.by]);
  $('wordsN').textContent = L('Tous les mots de la partie (', "All words in this game (") + wl.length + ')';
  setHTML($('words'), wl.length ? wl.slice().reverse().map(([w, by]) => '<li class="' + (by === i ? 'me' : 'them') + '"><a href="' + wikt(w) + '" target="_blank" rel="noopener">' + esc(w) + '</a></li>').join('') : L('<li class="muted">Aucun mot pour l\'instant.</li>', "<li class=\"muted\">No words yet.</li>"));
  $('quit').hidden = s === 'over';
}
function drawChat(){
  const cm = msgs.filter(m => m.g === curId).sort((x, y) => x.t - y.t).slice(-100);
  const ch = $('chat'), atEnd = ch.scrollHeight - ch.scrollTop - ch.clientHeight < 40;
  const html = cm.length ? cm.map(m => m.react ? '<li class="sys">' + (m.by === meK ? L('Tu as réagi ', "You reacted ") : esc(m.n) + L(' a réagi ', " reacted ")) + esc(m.txt) + ' · ' + ago(m.t) + '</li>' : '<li class="' + (m.by === meK ? 'me' : '') + '">' + esc(m.txt) + '<small>' + (m.by === meK ? '' : esc(m.n) + ' · ') + ago(m.t) + '</small></li>').join('') : L('<li class="muted" style="background:none;padding:0">Aucun message. Dis bonjour !</li>', "<li class=\"muted\" style=\"background:none;padding:0\">No messages. Say hello!</li>");
  if (ch.__h !== html) { ch.innerHTML = html; ch.__h = html; if (atEnd || !ch.dataset.g || ch.dataset.g !== curId) ch.scrollTop = ch.scrollHeight; ch.dataset.g = curId }
  const nu = unread(curId); $('chatDot').hidden = !nu; $('chatDot').textContent = nu;
}
