// Lecture et écriture des parties, écoute des changements, ménage automatique.
const netNote = t => { $('netnote').textContent = t; $('netnote').hidden = !t };
async function save(id, mutate){
  if (busy) return; busy = true;
  try {
    const ref = db.doc('games/' + id);
    const snap = await ref.get();
    if (!snap.exists) throw new Error('missing');
    const g = cleanGame(snap.data());
    const out = mutate(g);
    if (!out) return;
    await ref.set(out);
    games.set(id, out);
    pushAfterSave(g, out, id);
    if (celeNext) { const c = celeNext; kilnSnd(); setTimeout(() => celebrate(c), 60); if (c.bm) setTimeout(() => revealBest(c), c.full || c.pts >= 20 || (c.bon || []).length ? 3600 : 400) }
  } catch (e) {
    say(denied(e) ? L("La base de données a refusé l'enregistrement.", "The database refused to save.") : L("L'enregistrement a échoué. Vérifie ta connexion et réessaie.", "Saving failed. Check your connection and try again."), true);
  } finally { busy = false; celeNext = null; render() }
}
function listen(){
  stopListening();
  if (!db || !me) return;
  let timer = setTimeout(() => netNote(L('Les parties ne se chargent pas encore. Vérifie ta connexion.', "Games aren't loading yet. Check your connection.")), 10000);
  unsub = db.collection('games').where('pk', 'array-contains', meK).onSnapshot(snap => {
    if (!snap.metadata.fromCache) { clearTimeout(timer); netNote(''); loaded = true }
    const prev = new Map(games);
    games = new Map(snap.docs.map(d => [d.id, botNamed(cleanGame(d.data()))]));
    for (const [id, g] of games) {
      const s = state(g), was = prev.get(id);
      if (was && was.status === 'open' && s !== 'open') { joined(id, g, s); continue }
      if (was && g.status !== 'solo' && (s === 'mine' || s === 'judge') && state(was) !== s) {
        const t = s === 'judge' ? g.p[1 - idx(g)] + L(' conteste un mot : à toi de juger', " challenges a word: your call") : L("C'est ton tour contre ", "Your turn against ") + g.p[1 - idx(g)];
        if (id !== curId) banner(t);
        alertTurn(id, t);
      }
    }
    badge();
    housekeeping(); checkBadges();
    render();
  }, () => { clearTimeout(timer); accessLost() });
  unsubH = db.collection('hist').where('pk', 'array-contains', meK).onSnapshot(snap => { hist = new Map(snap.docs.map(d => [d.id, botNamed(cleanHist(d.data()))])); if (!snap.metadata.fromCache) histLoaded = true; housekeeping(); checkBadges(); render() }, () => {});
  myBadges = null;
  const bK = meK;
  db.doc(badgeKey(bK)).get().then(snap => { if (bK !== meK) return; myBadges = snap.exists ? snap.data() : { got: {}, loadedEmpty: true }; syncTheme(); checkBadges(); render() })
    .catch(() => { if (bK === meK) { myBadges = { got: {}, ro: true }; render() } });
  let firstM = true;
  unsubM = db.collection('msgs').where('pk', 'array-contains', meK).onSnapshot(snap => {
    const before = new Set(msgs.map(m => m.id));
    msgs = snap.docs.map(d => ({ ...cleanMsg(d.data()), id: d.id }));
    if (!firstM) for (const m of msgs) if (!before.has(m.id) && m.by !== meK && !(m.g === curId && chatVisible)) banner(m.n + ' : ' + (m.txt.length > 60 ? m.txt.slice(0, 60) + '…' : m.txt));
    firstM = false; if (curId && chatVisible) markRead(curId); render();
  }, () => {});
  openInvite();
}
let hkBusy = false;
async function housekeeping(){
  if (!db || !loaded || !histLoaded || hkBusy) return;
  hkBusy = true;
  try {
    for (const [id, g] of games) if (g.status === 'over' && !hist.has(id)) try { const hh = histOf(g); await db.doc('hist/' + id).set(hh); hist.set(id, hh) } catch (e) {}
    if (!cleaned) {
      cleaned = true;
      const lim = Date.now() - MONTH - DAY; // un jour de marge
      for (const [id, g] of [...games]) if ((g.updated || 0) < lim) { try { await db.doc('games/' + id).delete(); games.delete(id) } catch (e) {} }
      for (const m of msgs) if (m.t < lim) { try { await db.doc('msgs/' + m.id).delete() } catch (e) {} }
      try { const ps = await db.collection('prep').where('by', '==', meK).get(); for (const d of ps.docs) { const x = d.data(); if (!games.has(x.g) || !live(games.get(x.g)) || (x.t || 0) < lim) await db.doc('prep/' + d.id).delete() } } catch (e) {}
      try { const ds = await db.collection('defi').where('k', '==', meK).get(); for (const d of ds.docs) if ((d.data().t || 0) < lim) await db.doc('defi/' + d.id).delete() } catch (e) {}
    }
    await checkIdle();
  } catch (e) {} finally { hkBusy = false }
}
// ---------- relances 24 h / 48 h, forfait 72 h ----------
// Le Worker Cloudflare le fait chaque heure ; ici, filet de sécurité quand l'appli s'ouvre.
async function checkIdle(){
  for (const [id] of [...games]) {
    const g0 = games.get(id);
    if (!g0 || g0.status !== 'active' || idleTarget(g0) <= nudgeLevel(g0)) continue;
    try {
      const ref = db.doc('games/' + id), snap = await ref.get(); if (!snap.exists) continue;
      const g = cleanGame(snap.data()), t = idleTarget(g), i = idx(g);
      if (g.status !== 'active' || t <= nudgeLevel(g)) continue;
      const w = idleOf(g);
      if (t === 3) {
        forfeit(g); await ref.set(g); games.set(id, g);
        if (w !== i) notifyPlayer(g, id, L('Partie perdue par forfait contre ', "Game lost by forfeit against ") + g.p[1 - w] + L(' : 72 h sans jouer.', ": 72 h without playing."));
        else notifyPlayer(g, id, g.p[w] + L(' a déclaré forfait (72 h sans jouer) : tu gagnes la partie.', " forfeited (72 h without playing): you win the game."));
      } else {
        g.nudge = { at: g.updated, n: t }; await ref.set(g); games.set(id, g);
        if (w !== i) notifyPlayer(g, id, t === 1 ? g.p[1 - w] + L(" t'attend depuis 24 h. Forfait au bout de 72 h.", " has been waiting for 24 h. Forfeit after 72 h.") : L('Dernier rappel : plus que 24 h pour jouer contre ', "Last reminder: 24 h left to play against ") + g.p[1 - w] + L(', sinon forfait.', ", or it's a forfeit."));
      }
    } catch (e) {}
  }
}
