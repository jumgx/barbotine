// Défi du jour : même tirage de 7 lettres pour tout le monde, un seul essai.
function parisDay(){ return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date()) }
// ---------- défi du jour : même tirage de 7 lettres pour tout le monde, le mot qui rapporte le plus gagne ----------
const DEFI_FULL = 40;
const defiKey = (day, k) => 'defi/' + docId(day + '_' + k);
const fits = (w, letters) => { const c = {}; for (const x of letters) c[x] = (c[x] || 0) + 1; for (const x of w) { if (!c[x]) return false; c[x]-- } return true };
const defiPts = w => [...w].reduce((t, c) => t + VAL[c], 0) + (w.length === 7 ? DEFI_FULL : 0);
let defiCache = null, defiRows = [], defiPrev = [], defiDay = '', unsubD = null, defiInput = '', dDrag = null, dDragEnd = 0;
// Ordre des tuiles du défi, réorganisable par glisser-déposer (gardé pour la journée sur cet appareil).
function defiOrder(D){
  const k = 'barbotine.defiOrd.' + D.day, sv = store.get(k);
  if (sv && sv.length === 7 && [...sv].sort().join('') === D.letters.slice().sort().join('')) return [...sv];
  return D.letters.slice();
}
const setDefiOrder = (D, a) => store.set('barbotine.defiOrd.' + D.day, a.join(''));
function defiOf(day){
  if (defiCache && defiCache.day === day) return defiCache;
  if (!dict) return null;
  const D = Object.entries(LANG === 'en' ? DIST_EN : DIST15).filter(([c]) => c !== '?'), pool = []; for (const [c, n] of D) for (let k = 0; k < n; k++) pool.push(c);
  for (let tr = 0; tr < 40; tr++) {
    const r = rng('defi|' + day + '|' + tr), bag = pool.slice(), out = [];
    for (let k = 0; k < 7; k++) out.push(bag.splice(Math.floor(r() * bag.length) % bag.length, 1)[0]);
    const v = out.filter(c => 'AEIOUY'.includes(c)).length; if (v < 2 || v > 4) continue;
    const L = out.join(''); let best = null;
    for (const w0 of dict) { if (w0.length > 7 || w0.length < 2) continue; const w = w0.toUpperCase(); if (!fits(w, L)) continue; const p = defiPts(w); if (!best || p > best.p || (p === best.p && w.length > best.w.length)) best = { w, p } }
    if (best && best.w.length >= 5) { defiCache = { day, letters: out.sort((a, b) => VAL[a] - VAL[b] || a.localeCompare(b)), best }; return defiCache }
  }
  return null;
}
const defiDayKey = () => parisDay() + (LANG === 'en' ? '-en' : '');
function prevDay(day){ const d = new Date(day.slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10) + day.slice(10) }
function listenDefi(){
  const day = defiDayKey(); if (!db || !me || (day === defiDay && unsubD)) return;
  defiDay = day; if (unsubD) unsubD();
  unsubD = db.collection('defi').where('day', '==', day).onSnapshot(sn => { defiRows = sn.docs.map(d => cleanDefi(d.data())); render() }, () => {});
  db.collection('defi').where('day', '==', prevDay(day)).get().then(sn => { defiPrev = sn.docs.map(d => cleanDefi(d.data())); render() }).catch(() => {});
}
function renderDefi(){
  const el = $('defi'); listenDefi();
  const day = defiDayKey(), D = defiOf(day); if (!D) { el.hidden = true; return }
  const mine = defiRows.find(r => r.k === meK), used = {};
  const tiles = defiOrder(D).map((c, k) => { const n = [...defiInput].filter(x => x === c).length; used[c] = (used[c] || 0) + 1; const off = used[c] <= n; return '<button type="button" class="dt' + (off ? ' off' : '') + '" data-l="' + c + '" data-k="' + k + '">' + c + '<sub>' + VAL[c] + '</sub></button>' }).join('');
  const rows = defiRows.slice().sort((a, b) => b.p - a.p || a.t - b.t);
  const lead = rows.length ? '<ol class="dlist">' + rows.map((r, k) => '<li' + (r.k === meK ? ' class="me"' : '') + '><span>' + (k === 0 ? '🏆 ' : '') + esc(r.k === meK ? L('Toi', "You") : r.n) + '</span><span>' + (mine ? wlink(r.w) + ' · ' : '') + '<b>' + r.p + L(' pts</b></span></li>', " pts</b></span></li>")).join('') + '</ol>' : L('<p class="muted" style="margin:6px 0 0">Personne n\'a encore joué aujourd\'hui.</p>', "<p class=\"muted\" style=\"margin:6px 0 0\">Nobody has played today yet.</p>");
  const pr = defiPrev.slice().sort((a, b) => b.p - a.p || a.t - b.t)[0];
  const prevT = pr ? L('<p class="muted" style="margin:10px 0 0;font-size:13px">Hier : ', "<p class=\"muted\" style=\"margin:10px 0 0;font-size:13px\">Yesterday: ") + esc(pr.k === meK ? L('tu as gagné', "you won") : pr.n + L(' a gagné', " won")) + L(' avec ', " with ") + wlink(pr.w) + ' (' + pr.p + L(' pts).</p>', " pts).</p>") : '';
  const html = L('<h2 style="font-size:18px;margin:0">Défi du jour</h2><p class="muted" style="margin:2px 0 8px;font-size:13.5px">Le même tirage pour tout le monde. Trouve le mot qui rapporte le plus (+', "<h2 style=\"font-size:18px;margin:0\">Daily challenge</h2><p class=\"muted\" style=\"margin:2px 0 8px;font-size:13.5px\">The same draw for everyone. Find the highest-scoring word (+") + DEFI_FULL + L(' si tu utilises les 7 lettres). ', " if you use all 7 letters). ") + (mine ? L('Tu as joué ton mot du jour : reviens demain pour un nouveau tirage.', "You've played today's word: see you tomorrow for a new draw.") : L('Fais glisser les tuiles pour chercher des combinaisons, touche-les pour écrire ton mot. <b>Un seul essai par jour.</b>', "Drag the tiles to try combinations, tap them to spell your word. <b>One try per day.</b>")) + '</p>' +
    '<div class="dtiles">' + tiles + '</div>' + (mine ? '' :
    L('<form id="defiForm" class="row" style="margin-top:8px"><input id="defiIn" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Ton mot" value="', "<form id=\"defiForm\" class=\"row\" style=\"margin-top:8px\"><input id=\"defiIn\" maxlength=\"7\" autocomplete=\"off\" autocapitalize=\"characters\" placeholder=\"Your word\" value=\"") + esc(defiInput) + L('" style="flex:1 1 120px;text-transform:uppercase"><button class="main">Valider</button></form><div class="dsec"><button type="button" data-d="mix">Mélanger</button><button type="button" data-d="clear">Effacer le mot</button></div>', "\" style=\"flex:1 1 120px;text-transform:uppercase\"><button class=\"main\">Submit</button></form><div class=\"dsec\"><button type=\"button\" data-d=\"mix\">Shuffle</button><button type=\"button\" data-d=\"clear\">Clear word</button></div>")) +
    '<p id="defiMsg" class="muted" style="margin:6px 0 0;min-height:1.2em"></p>' +
    (mine ? L('<p style="margin:4px 0 8px">Ton mot : <b>', "<p style=\"margin:4px 0 8px\">Your word: <b>") + wlink(mine.w) + '</b>, ' + mine.p + L(' pts. Meilleur mot possible : ', " pts. Best possible word: ") + wlink(D.best.w) + ' (' + D.best.p + L(' pts).</p>', " pts).</p>") : L('<p class="muted" style="margin:4px 0 8px;font-size:13px">Les mots des autres s\'affichent une fois que tu as joué.</p>', "<p class=\"muted\" style=\"margin:4px 0 8px;font-size:13px\">Other players' words show once you've played.</p>")) + lead + prevT;
  if (el.__h !== html) { const msg = $('defiMsg') ? $('defiMsg').textContent : '', focus = document.activeElement && document.activeElement.id === 'defiIn'; el.innerHTML = html; el.__h = html; $('defiMsg').textContent = msg; if (focus) { const inp = $('defiIn'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length) } }
  el.hidden = false;
}
document.addEventListener('click', e => {
  const t = e.target.closest('#defi .dt'), c = e.target.closest('#defi [data-d="clear"]'), mx = e.target.closest('#defi [data-d="mix"]');
  if (c) { defiInput = ''; render(); return }
  if (mx) { const D = defiOf(defiDayKey()); if (D) { setDefiOrder(D, shuffle(defiOrder(D))); render() } return }
  if (t && Date.now() - dDragEnd < 350) return;
  if (!t || t.classList.contains('off') || defiInput.length >= 7 || !$('defiIn')) return;
  defiInput += t.dataset.l; toc(); render();
});
// glisser-déposer des tuiles du défi
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('#defi .dt'); if (!t || e.button > 0) return;
  dDrag = { el: t, k: +t.dataset.k, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
});
document.addEventListener('pointermove', e => {
  if (!dDrag || e.pointerId !== dDrag.id) return;
  const dx = e.clientX - dDrag.x, dy = e.clientY - dDrag.y;
  if (!dDrag.on) { if (Math.hypot(dx, dy) < 6) return; dDrag.on = true; dDrag.el.classList.add('drag'); dDrag.slots = [...document.querySelectorAll('#defi .dt')].map(b => { const r = b.getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width + 6 } }) }
  e.preventDefault();
  dDrag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.12) rotate(-4deg)';
  const S = dDrag.slots, m0 = S[dDrag.k], px = m0.cx + dx, py = m0.cy + dy;
  let to = 0, bd = 1e9; S.forEach((s2, q) => { const d2 = Math.hypot(s2.cx - px, (s2.cy - py) * 2); if (d2 < bd) { bd = d2; to = q } });
  dDrag.to = to;
  document.querySelectorAll('#defi .dt').forEach((b, q) => { if (q === dDrag.k) return; let sh = 0; if (dDrag.k < to && q > dDrag.k && q <= to) sh = -1; if (dDrag.k > to && q < dDrag.k && q >= to) sh = 1; b.style.transform = sh ? 'translateX(' + sh * S[q].w + 'px)' : '' });
}, { passive: false });
const endDDrag = e => {
  if (!dDrag || (e && e.pointerId !== dDrag.id)) return;
  const d0 = dDrag; dDrag = null;
  if (!d0.on) return;
  dDragEnd = Date.now();
  document.querySelectorAll('#defi .dt').forEach(b => { b.style.transform = ''; b.classList.remove('drag') });
  const D = defiOf(defiDayKey()); if (!D || d0.to == null || d0.to === d0.k) return;
  const a = defiOrder(D), [c] = a.splice(d0.k, 1); a.splice(d0.to, 0, c); setDefiOrder(D, a); toc(); render();
};
document.addEventListener('pointerup', endDDrag); document.addEventListener('pointercancel', endDDrag);
document.addEventListener('input', e => { if (e.target.id !== 'defiIn') return; const D = defiOf(defiDayKey()); let v = e.target.value.toUpperCase().normalize('NFD').replace(/[^A-Z]/g, ''); while (D && v && !fits(v, D.letters.join(''))) v = v.slice(0, -1); defiInput = v; if (e.target.value !== v) e.target.value = v; render() });
document.addEventListener('submit', async e => {
  if (e.target.id !== 'defiForm') return; e.preventDefault();
  const day = defiDayKey(), D = defiOf(day), m = $('defiMsg'), w = defiInput;
  if (!D || !db) return;
  if (w.length < 2) { m.textContent = L('Un mot fait au moins 2 lettres.', "A word has at least 2 letters."); return }
  if (!fits(w, D.letters.join(''))) { m.textContent = L('Utilise seulement les lettres du tirage.', "Use only the letters in the draw."); return }
  if (!inDict(w.toLowerCase())) { m.textContent = w + L(" n'est pas dans le dictionnaire.", " isn't in the dictionary."); return }
  const p = defiPts(w), mine = defiRows.find(r => r.k === meK);
  if (mine) { m.textContent = L('Tu as déjà joué le défi aujourd\'hui.', "You've already played today's challenge."); return }
  confirmBox(L('Valider ', "Submit ") + w + L(' pour ', " for ") + p + L(' pts ?', " pts?"), L('Tu n\'as qu\'un essai par jour : ce mot sera ton mot du défi aujourd\'hui.', "You only get one try per day: this will be your challenge word today."), async () => {
  try {
    const ex = await db.doc(defiKey(day, meK)).get(); if (ex.exists) { defiRows = [...defiRows.filter(r => r.k !== meK), cleanDefi(ex.data())]; render(); return }
    const row = { day, k: meK, n: me, w, p, t: Date.now() };
    await db.doc(defiKey(day, meK)).set(row);
    defiRows = [...defiRows.filter(r => r.k !== meK), row]; defiInput = ''; render();
    $('defiMsg').textContent = w + ' : ' + p + L(' pts', " pts") + (p >= D.best.p ? L(". C'est le meilleur mot possible, bravo !", ". That's the best possible word, well done!") : L(' enregistrés.', " saved.")); kilnSnd();
  } catch (err) { $('defiMsg').textContent = denied(err) ? L('La base de données refuse le défi. Recharge la page et réessaie.', "The database refuses the challenge. Reload the page and try again.") : L("Le mot n'a pas pu être enregistré. Vérifie ta connexion.", "The word couldn't be saved. Check your connection.") }
  });
});
