// Nouvelle partie : adversaire connu, bot, ou lien d'invitation.
// Partie ouverte : status 'open' et pk[1] = OPEN_K (plus long que 20 caractères, donc jamais un vrai pseudo).
let creating = false;
async function createGame(name, lv){
  if (!db || !me || creating) return null;
  creating = true; $('newErr').textContent = '';
  const id = newId();
  let bag = newBag(SIZE, LANG); const r0 = bag.slice(-7); bag = bag.slice(0, -7); const r1 = bag.slice(-7); bag = bag.slice(0, -7);
  const now = Date.now();
  const g = { lang: LANG, p: [me, name || '?'], pk: [meK, lv ? BOT_K + lv : name ? key(name) : OPEN_K], board: '.'.repeat(SIZE * SIZE), racks: [r0, r1], bag, scores: [0, 0], turn: Math.random() < .5 ? 0 : 1, status: lv ? 'solo' : name ? 'active' : 'open', zero: 0, pending: null, extra: [], log: [], last: [], created: now, updated: now };
  g.glaze = pickGlaze(g.board);
  try { await db.doc('games/' + id).set(g); games.set(id, g); return id }
  catch (err) { $('newErr').textContent = denied(err) ? L("La base de données a refusé la création de la partie. Recharge la page et réessaie.", "The database refused to create the game. Reload the page and try again.") : L('La partie n\'a pas pu être créée. Vérifie ta connexion et réessaie.', "The game couldn't be created. Check your connection and try again."); return null }
  finally { creating = false }
}
async function startGame(name){
  const id = await createGame(name); if (!id) return;
  const g = games.get(id);
  notifyPlayer(g, id, me + L(" t'a lancé une partie", " started a game with you") + (g.turn === 1 ? L(' : à toi de jouer !', ": your turn!") : '.'));
  location.hash = 'p-' + id;
}
async function startBot(lv){ const id = await createGame(BOTN[lv], lv); if (id) location.hash = 'p-' + id }
const BOTD = { 1: L('Il joue des mots courts qui rapportent peu.', 'It plays short words for few points.'), 2: L('Il joue des coups corrects, mais laisse passer les meilleurs.', 'It plays decent moves but misses the best ones.'), 3: L('Il joue à chaque tour le coup qui rapporte le plus de points.', 'It plays the highest-scoring move every turn.') };
$('bots').addEventListener('click', e => {
  const b = e.target.closest('[data-lv]'); if (!b) return; const lv = +b.dataset.lv;
  confirmBox(L('Nouvelle partie contre ', 'New game against ') + BOTN[lv] + ' ?', BOTD[lv] + L(' La partie commence tout de suite.', ' The game starts right away.'), () => startBot(lv));
});
// Personnes déjà rencontrées (statistiques permanentes + parties en cours), la plus récente d'abord.
let knownAll = false;
function renderKnown(){
  const by = new Map();
  for (const [t, x] of [...[...hist.values()].map(h => [h.ended || 0, h]), ...[...games.values()].filter(g => state(g) !== 'open').map(g => [g.updated || 0, g])]) {
    const i = x.pk.indexOf(meK), k = x.pk[1 - i]; if (i < 0 || k === meK || botLv(k)) continue;
    if (!by.has(k) || by.get(k).t < t) by.set(k, { t, n: x.p[1 - i] });
  }
  const l = [...by.values()].sort((a, b) => b.t - a.t), few = knownAll || l.length <= 7 ? l : l.slice(0, 6);
  $('knownBox').hidden = !l.length;
  setHTML($('known'), few.map(o => '<button type="button" data-opp="' + esc(o.n) + '">' + avH(o.n) + '<span class="nm">' + esc(o.n) + '</span></button>').join('') + (few.length < l.length ? '<button type="button" class="more" data-more>' + L('Voir tout (', "See all (") + l.length + ')</button>' : ''));
}
$('known').addEventListener('click', e => {
  if (e.target.closest('[data-more]')) { knownAll = true; renderKnown(); return }
  const b = e.target.closest('[data-opp]'); if (!b) return; const n = b.dataset.opp;
  confirmBox(L('Nouvelle partie avec ', "New game with ") + n + ' ?', L('La partie commence tout de suite.', "The game starts right away."), () => startGame(n));
});
$('invNew').addEventListener('click', async () => { const id = await createGame(null); if (id) { render(); showInvite(id) } });
let invId = null;
const invUrl = id => appUrl() + '#i-' + id;
const invText = () => L('Viens jouer avec moi à Barbotine ! Ouvre ce lien, choisis ton pseudo et notre partie commence : ', "Come play Barbotine with me! Open this link, pick your username and our game begins: ");
function showInvite(id){
  invId = id; const u = invUrl(id), t = encodeURIComponent(invText() + u);
  $('invUrl').value = u; $('invSms').href = 'sms:?&body=' + t; $('invWa').href = 'https://wa.me/?text=' + t;
  $('invSms').hidden = !matchMedia('(pointer:coarse)').matches; $('invMore').hidden = !navigator.share;
  $('invOv').hidden = false; $('invClose').focus({ preventScroll: true });
}
const hideInvite = () => { $('invOv').hidden = true; invId = null };
$('invClose').addEventListener('click', hideInvite);
$('invOv').addEventListener('click', e => { if (e.target.id === 'invOv') hideInvite() });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideInvite() });
$('invUrl').addEventListener('focus', e => e.target.select());
$('invCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('invUrl').value); $('invCopy').textContent = L('Lien copié', "Link copied"); setTimeout(() => $('invCopy').textContent = L('Copier le lien', "Copy link"), 2000) } catch (e) { $('invUrl').focus() }
});
$('invMore').addEventListener('click', () => { navigator.share({ title: 'Barbotine', text: invText().replace(/ : $|: $/, ''), url: $('invUrl').value }).catch(() => {}) });
$('invDel').addEventListener('click', async () => {
  const id = invId; if (!id) return;
  try {
    const ref = db.doc('games/' + id), s = await ref.get();
    if (s.exists && s.data().status !== 'open') { hideInvite(); return }
    // Les règles n'autorisent à supprimer qu'une partie ancienne : on la date d'abord de 1970.
    if (s.exists) { await ref.set({ ...s.data(), status: 'void', updated: 0 }); await ref.delete() }
    games.delete(id); hideInvite(); render(); banner(L('Invitation annulée : le lien ne marche plus.', "Invitation cancelled: the link no longer works."));
  } catch (e) { banner(L("L'invitation n'a pas pu être annulée. Vérifie ta connexion et réessaie.", "The invitation couldn't be cancelled. Check your connection and try again.")) }
});
// Côté invitant : quelqu'un vient de rejoindre.
function joined(id, g, s){
  const t = g.p[1 - idx(g)] + L(' a rejoint ta partie', " joined your game") + (s === 'mine' ? L(' : à toi de jouer !', ": your turn!") : '.');
  banner(t, 5000); alertTurn(id, t);
  if (invId === id) { hideInvite(); location.hash = 'p-' + id }
}
// Côté invité : le lien est gardé sur l'appareil le temps de se connecter ou de créer son pseudo.
let invBusy = false;
async function openInvite(){
  const id = store.get(INV_K); if (!id || !db || !me || invBusy) return;
  invBusy = true;
  const end = t => { store.set(INV_K, ''); if (t) banner(t, 7000) };
  const used = () => end(L('Cette invitation a déjà été utilisée par quelqu\'un d\'autre. Demande un nouveau lien.', "Someone else already used this invitation. Ask for a new link."));
  try {
    const ref = db.doc('games/' + id), snap = await ref.get(), g = snap.exists && cleanGame(snap.data());
    if (!g || g.status === 'void') return end(L('Cette invitation n\'existe plus. Demande un nouveau lien.', "This invitation no longer exists. Ask for a new link."));
    if (g.pk.includes(meK)) { end(); games.set(id, g); render(); if (g.status === 'open') showInvite(id); else location.hash = 'p-' + id; return }
    if (g.status !== 'open') return used();
    const o = { ...g, p: [g.p[0], me], pk: [g.pk[0], meK], status: 'active', updated: Date.now() };
    await ref.set(o);
    // Deux personnes ont pu ouvrir le lien au même instant : la dernière écriture gagne, on relit pour le savoir.
    await new Promise(r => setTimeout(r, 700));
    const now = cleanGame((await ref.get()).data()); if (!now.pk.includes(meK)) return used();
    end(); games.set(id, now); location.hash = 'p-' + id;
    banner(L('Tu joues avec ', "You're playing with ") + g.p[0] + (now.turn === 1 ? L(' : à toi de commencer !', ": you start!") : L('. C\'est à son tour de commencer.', ". They go first.")), 5000);
    notifyPlayer(now, id, me + L(' a rejoint ta partie', " joined your game") + (now.turn === 0 ? L(' : à toi de jouer !', ": your turn!") : '.'));
  } catch (e) { if (denied(e)) return used(); banner(L("L'invitation n'a pas pu s'ouvrir. Vérifie ta connexion et recharge la page.", "The invitation couldn't be opened. Check your connection and reload the page."), 7000) }
  finally { invBusy = false }
}
let noteFor = null;
async function inviteNote(){
  const id = store.get(INV_K), n = $('invNote'); n.hidden = !id; if (!id) { noteFor = null; return }
  if (noteFor === id) return;
  const txt = w => (w || L('Quelqu\'un', "Someone")) + L(' t\'invite à jouer. Crée ton pseudo, ou reconnecte-toi, et la partie s\'ouvre.', " invites you to play. Create your username, or sign back in, and the game opens.");
  n.textContent = txt(); if (!db) return;
  noteFor = id;
  try {
    const s = await db.doc('games/' + id).get(), g = s.exists && cleanGame(s.data()); if (noteFor !== id) return;
    if (g && g.status === 'open') n.textContent = txt(g.p[0]);
    else if (g && g.status !== 'void') n.textContent = L('Cette invitation a déjà servi. Si c\'est toi qui l\'as utilisée, reconnecte-toi. Sinon, demande un nouveau lien.', "This invitation has already been used. If it was you, sign back in. Otherwise, ask for a new link.");
    else n.textContent = L('Cette invitation n\'existe plus. Demande un nouveau lien.', "This invitation no longer exists. Ask for a new link.");
  } catch (e) { noteFor = null; if (denied(e)) n.textContent = L('Cette invitation a déjà servi. Si c\'est toi qui l\'as utilisée, reconnecte-toi. Sinon, demande un nouveau lien.', "This invitation has already been used. If it was you, sign back in. Otherwise, ask for a new link.") }
}
