// Badges : liste, attribution, étagère et galerie de l'accueil.
// --- badges ---
const BADGES = [
  { id: 'premier', n: L('Premier tour de main', "First throw"), d: L('Poser ton premier mot.', "Play your first word."), f: 0 },
  { id: 'long7', n: L('Grand vase', "Tall vase"), d: L('Former un mot de 7 lettres ou plus.', "Make a word of 7 letters or more."), f: 1 },
  { id: 'long9', n: L('Amphore géante', "Giant amphora"), d: L('Former un mot de 9 lettres ou plus.', "Make a word of 9 letters or more."), f: 6 },
  { id: 'p40', n: L('Belle cuisson', "Fine firing"), d: L('Marquer 40 points en un coup.', "Score 40 points in one move."), f: 2 },
  { id: 'p60', n: L('Grand feu', "High fire"), d: L('Marquer 60 points en un coup.', "Score 60 points in one move."), f: 3 },
  { id: 'p80', n: L('Four légendaire', "Legendary kiln"), d: L('Marquer 80 points en un coup.', "Score 80 points in one move."), f: 7 },
  { id: 'full', n: L('Fournée complète', "Full kiln"), d: L('Poser tes 7 tuiles d\'un coup.', "Play all 7 tiles at once."), f: 4 },
  { id: 'glaze', n: L('Chasseuse d\'émail', "Glaze hunter"), d: L('Couvrir une case du four surprise.', "Cover a surprise-kiln square."), f: 5 },
  { id: 'wod', n: L('Mot du jour', "Word of the day"), d: L('Poser le mot du jour sur le plateau.', "Play the word of the day on the board."), f: 1 },
  { id: 'contest', n: L('Avocate de l\'argile', "Clay's advocate"), d: L('Faire accepter un mot contesté.', "Get a challenged word accepted."), f: 2 },
  { id: 'win1', n: L('Première victoire', "First win"), d: L('Gagner une partie.', "Win a game."), f: 0 },
  { id: 'win5', n: L('Main sûre', "Steady hand"), d: L('Gagner 5 parties.', "Win 5 games."), f: 3 },
  { id: 'win10', n: L('Maîtresse potière', "Master potter"), d: L('Gagner 10 parties.', "Win 10 games."), f: 7 },
  { id: 'games10', n: L('Habituée de l\'atelier', "Studio regular"), d: L('Terminer 10 parties.', "Finish 10 games."), f: 5 },
  { id: 'remontada', n: L('Retour de flamme', "Comeback"), d: L('Gagner après avoir eu 30 points de retard.', "Win after trailing by 30 points."), f: 4 },
  { id: 'chat20', n: L('Bavarde du tour', "Chatterbox"), d: L('Envoyer 20 messages.', "Send 20 messages."), f: 6 },
  { id: 'best', n: L('Geste parfait', 'Perfect gesture'), d: L('Trouver le meilleur coup possible.', 'Find the best possible move.'), f: 2 },
  { id: 'multi3', n: L('Trois anses', 'Three handles'), d: L("Former 3 mots en un seul coup.", 'Make 3 words in one move.'), f: 5 },
  { id: 'rare', n: L('Pigment rare', 'Rare pigment'), d: L('Former un mot avec K, W, X, Y ou Z.', 'Make a word with J, Q, X or Z.'), f: 1 },
  { id: 'vow4', n: L('Vase qui chante', 'Singing vase'), d: L('Former un mot avec 4 voyelles ou plus.', 'Make a word with 4 vowels or more.'), f: 6 },
  { id: 'short20', n: L('Petit pot, grand effet', 'Small pot, big effect'), d: L('Marquer 20 points avec des mots de 3 lettres ou moins.', 'Score 20 points with words of 3 letters or fewer.'), f: 0 },
  { id: 'score300', n: L('Haute température', 'High temperature'), d: L('Marquer 300 points en une partie.', 'Score 300 points in one game.'), f: 3 },
  { id: 'win25', n: L("Trésor de l'atelier", 'Studio treasure'), d: L('Gagner 25 parties.', 'Win 25 games.'), f: 7 },
  { id: 'games25', n: L('Les mains dans la terre', 'Hands in the clay'), d: L('Terminer 25 parties.', 'Finish 25 games.'), f: 4 }
];
if (TH) for (const b of BADGES) { b.n = TH.badges[b.id] || b.n; if (b.id === 'glaze') b.d = TH.glazeD }
let myBadges = null, badgeBusy = false;
const badgeKey = k => 'badges/' + docId(k);
function earnedBadges(){
  const got = new Set(), plays = [];
  for (const g of games.values()) { const i = idx(g); for (const e of g.log || []) if (e.k === 'play' && e.by === i) plays.push(e) }
  if (plays.length) got.add('premier');
  for (const e of plays) {
    const L = Math.max(0, ...(e.w || []).map(w => w.length));
    if (L >= 7) got.add('long7'); if (L >= 9) got.add('long9');
    if (e.p >= 40) got.add('p40'); if (e.p >= 60) got.add('p60'); if (e.p >= 80) got.add('p80');
    if (e.full) got.add('full'); if ((e.bon || []).includes('glaze')) got.add('glaze'); if ((e.bon || []).includes('wod')) got.add('wod'); if (e.ok) got.add('contest');
    const ws = e.w || [];
    if (e.bm && e.p >= e.bm.p) got.add('best'); if (ws.length >= 3) got.add('multi3');
    if (ws.some(w => (LANG === 'en' ? /[JQXZ]/ : /[KWXYZ]/).test(w))) got.add('rare'); if (ws.some(w => (w.match(/[AEIOUY]/g) || []).length >= 4)) got.add('vow4');
    if (ws.length && L <= 3 && e.p >= 20) got.add('short20');
  }
  let wins = 0, done = 0, top = 0;
  for (const hh of hist.values()) { const i = hh.pk.indexOf(meK); if (i < 0) continue; done++; top = Math.max(top, hh.scores[i]); if (hh.winner === i) wins++; if (hh.remontada && hh.remontada[i]) got.add('remontada') }
  for (const [gid, g] of games) if (g.status === 'over' && !hist.has(gid)) { done++; top = Math.max(top, g.scores[idx(g)]); if (g.winner === idx(g)) wins++ }
  if (wins >= 1) got.add('win1'); if (wins >= 5) got.add('win5'); if (wins >= 10) got.add('win10'); if (done >= 10) got.add('games10');
  if (wins >= 25) got.add('win25'); if (done >= 25) got.add('games25'); if (top >= 300) got.add('score300');
  if (msgs.filter(m => m.by === meK && !m.react).length >= 20) got.add('chat20');
  return got;
}
async function checkBadges(){
  if (!db || !loaded || !histLoaded || myBadges === null || myBadges.ro || badgeBusy) return;
  const have = myBadges.got || {}, now = earnedBadges(), fresh = [...now].filter(b => !have[b]);
  if (!fresh.length) return;
  badgeBusy = true;
  try {
    const got = { ...have }; fresh.forEach(b => got[b] = Date.now());
    const th = myBadges.theme ? { theme: myBadges.theme, themeT: myBadges.themeT } : {};
    await db.doc(badgeKey(meK)).set({ name: me, got, ...th });
    const first = !Object.keys(have).length && myBadges.loadedEmpty;
    myBadges = { got, ...th };
    const b = BADGES.find(x => x.id === fresh[0]);
    setTimeout(() => showCele(fresh.length > 1 ? fresh.length + L(' nouveaux badges !', " new badges!") : L('Nouveau badge !', "New badge!"), fresh.length > 1 ? fresh.map(id => BADGES.find(x => x.id === id).n).join(' · ') : b.n + ' : ' + b.d, 0, 2, '<div class="cele-b">' + TX('shelfNew', L('Retrouve-les sur ton étagère, à l\'accueil.', 'Find them on your shelf, on the home screen.')) + '</div>'), first ? 1500 : 900);
    render();
  } catch (e) {} finally { badgeBusy = false }
}
const SHAPES = [
  'M14 40h20c0-8 6-12 6-20 0-6-6-8-6-12h-20c0 4-6 6-6 12 0 8 6 12 6 20z',
  'M16 40h16c4-6 8-10 8-18 0-7-5-10-7-14h-18c-2 4-7 7-7 14 0 8 4 12 8 18z',
  'M10 40h28c2-10 4-14 4-20H6c0 6 2 10 4 20z',
  'M18 40h12c6-4 10-9 10-16s-6-10-9-10V6h-14v8c-3 0-9 3-9 10s4 12 10 16z',
  'M20 40h8c8-4 12-10 12-18 0-6-5-10-10-11 0-3 2-4 2-7H16c0 3 2 4 2 7-5 1-10 5-10 11 0 8 4 14 12 18z',
  'M12 40h24l4-30c-6-3-26-3-32 0z',
  'M19 40h10c5-8 9-14 9-22S30 6 24 6 10 10 10 18s4 14 9 22z',
  'M15 40h18c3-3 7-8 7-15 0-5-3-9-8-11l2-8H14l2 8c-5 2-8 6-8 11 0 7 4 12 7 15z'
];
// Petite blague de fin de partie, pour les thèmes qui en ont : toujours la même pour une partie donnée.
function jokeHTML(sd){ const J = TH && TH.jokes; if (!J) return ''; let h = 7; for (const c of sd) h = (h * 31 + c.charCodeAt(0)) >>> 0; const [q, a] = J[h % J.length]; return '<div class="joke"><b>' + TX('joke', '') + '</b> ' + esc(q) + (a ? '<br><i>' + esc(a) + '</i>' : '') + '</div>' }
function renderShelf(){
  const el = $('shelf'); if (!el) return;
  const got = { ...((myBadges && myBadges.got) || {}) };
  if (me && loaded) for (const b of earnedBadges()) got[b] = got[b] || 1;
  const LIST = BADGES.filter(b => b.id !== 'wod' || got[b.id]); // mot du jour retiré : badge gardé seulement s'il est déjà gagné
  const n = LIST.filter(b => got[b.id]).length;
  el.hidden = !me;
  const html = '<h2 style="font-size:18px">' + TX('shelf', L('Étagère', 'Shelf')) + ' <span class="muted" style="font-weight:600">' + n + ' / ' + LIST.length + '</span></h2><div class="shelf">' + LIST.map(b => {
    const k = BADGES.indexOf(b), on = !!got[b.id], col = GLAZES[(k * 3) % GLAZES.length][0];
    return '<button class="bdg' + (on ? ' on' : '') + '" data-b="' + b.id + '" title="' + esc(b.n + ' : ' + b.d) + '">' + (TH ? '<span class="ba">' + TH.badge(k, on) + '</span>' : '<svg viewBox="0 0 48 44" width="44" height="40" aria-hidden="true"><path d="' + SHAPES[b.f] + '" fill="' + (on ? col : 'none') + '" stroke="' + (on ? '#3b2118' : '#b9a48f') + '" stroke-opacity="' + (on ? '.25' : '1') + '" stroke-width="1.5" stroke-dasharray="' + (on ? '0' : '3 3') + '"/></svg>') + '<span>' + esc(on ? b.n : '?') + '</span></button>';
  }).join('') + '</div><p class="muted" id="bdgInfo" style="margin:8px 0 0;min-height:20px">' + TX('shelfTip', L('Touche une pièce pour voir comment l\'obtenir.', 'Tap a piece to see how to earn it.')) + '</p>';
  setHTML(el, html);
}
function renderGallery(){
  const el = $('gallery'); if (!el) return;
  const items = [...hist.entries()].filter(([, h]) => h.pk.includes(meK)).sort((a, b) => b[1].ended - a[1].ended).slice(0, 12);
  el.hidden = !items.length; if (!items.length) return;
  const html = '<h2 style="font-size:18px">' + TX('gallery', L('Galerie des pièces', 'Gallery')) + '</h2><div class="gal">' + items.map(([id, h]) => { const i = h.pk.indexOf(meK), o = 1 - i, sd = h.seed || id; return '<div class="gv">' + vaseSVG(sd, 72) + '<b>' + esc(vaseName(sd)) + '</b><span>' + (h.winner === i ? L('Gagnée', "Won") : h.winner === -1 ? L('Égalité', "Draw") : L('Perdue', "Lost")) + ' · ' + h.scores[i] + '–' + h.scores[o] + L('<br>contre ', "<br>vs ") + esc(h.p[o]) + '</span></div>' }).join('') + '</div>';
  setHTML(el, html);
}
