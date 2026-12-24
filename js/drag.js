// Glisser-déposer des tuiles (chevalet et plateau).
let drag = null, dragEnd = 0;
function canMove(){ const g = games.get(curId); return g && (state(g) === 'mine' || state(g) === 'wait') && !xmode && !busy }
function canSort(){ const g = games.get(curId); return g && g.status !== 'over' && !xmode && !busy }
document.addEventListener('pointerdown', e => {
  dragEnd = 0;
  if (e.button && e.button !== 0) return;
  const mv = canMove();
  if (!mv && !canSort()) return;
  const rt = e.target.closest('#rack .rt:not(.used)'), c = mv && e.target.closest('#board .c.mv');
  if (!rt && !c) return;
  drag = rt ? { from: 'rack', r: +rt.dataset.r, el: rt } : { from: 'board', i: +c.dataset.k, el: c.querySelector('.t') };
  drag.x = e.clientX; drag.y = e.clientY; drag.on = false;
});
function dropTarget(x, y){ const el = document.elementFromPoint(x, y); return el ? (el.closest('#board .c') || el.closest('#rack .rt') || el.closest('#rack')) : null }
let hot = null;
document.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.on = true; sel = null;
    const r = drag.el.getBoundingClientRect(), w = Math.max(r.width, 44);
    const gh = document.createElement('div'); gh.className = 'rt ghost';
    gh.innerHTML = drag.el.innerHTML; gh.style.width = w + 'px'; gh.style.height = w + 'px'; gh.style.fontSize = (w * .55) + 'px';
    document.body.appendChild(gh); drag.gh = gh; drag.el.classList.add('dragging');
    drag.slots = [...document.querySelectorAll('#rack .rt')].map(el => { const b = el.getBoundingClientRect(); return { el, cx: b.left + b.width / 2, cy: b.top + b.height / 2, l: b.left, r: b.right, t: b.top, b: b.bottom } });
    buzz(8);
  }
  e.preventDefault();
  drag.gh.style.left = e.clientX + 'px'; drag.gh.style.top = e.clientY + 'px';
  const t = dropTarget(e.clientX, e.clientY), c = t && t.classList.contains('c') && canMove() ? t : null;
  if (drag.from === 'rack') sortPreview(e.clientX, e.clientY);
  drag.gh.classList.toggle('over', !!c);
  if (hot !== c) { if (hot) hot.classList.remove('drop'); hot = c; if (c) c.classList.add('drop') }
}, { passive: false });
function inRack(x, y){ const s = drag.slots; if (!s || !s.length) return false; const t = Math.min(...s.map(o => o.t)), b = Math.max(...s.map(o => o.b)), l = Math.min(...s.map(o => o.l)), r = Math.max(...s.map(o => o.r)); return y > t - 28 && y < b + 28 && x > l - 20 && x < r + 20 }
function sortPreview(x, y){
  const s = drag.slots, rack = $('rack');
  if (!inRack(x, y)) { if (drag.ti !== undefined) { drag.ti = undefined; rack.classList.remove('sorting'); s.forEach(o => o.el.style.transform = '') } return }
  const vert = s.length > 1 && Math.abs(s[1].cy - s[0].cy) > Math.abs(s[1].cx - s[0].cx);
  let ti = 0, best = 1e9; s.forEach((o, k) => { const dd = vert ? Math.abs(o.cy - y) : Math.abs(o.cx - x); if (dd < best) { best = dd; ti = k } });
  if (ti === drag.ti) return;
  drag.ti = ti; rack.classList.add('sorting');
  const d = drag.r, step = s.length > 1 ? (vert ? s[1].cy - s[0].cy : s[1].cx - s[0].cx) : 0;
  s.forEach((o, k) => { let dx = 0; if (ti > d && k > d && k <= ti) dx = -step; else if (ti < d && k >= ti && k < d) dx = step; o.el.style.transform = dx ? (vert ? 'translateY(' : 'translateX(') + dx + 'px)' : '' });
}
function moveInRack(d, ti){
  if (ti === undefined || ti === d) return;
  const order = rk.map((_, k) => k); order.splice(d, 1); order.splice(ti, 0, d);
  rk = order.map(k => rk[k]);
  placed.forEach(p => p.r = order.indexOf(p.r));
  xsel = new Set([...xsel].map(k => order.indexOf(k)));
  sel = null;
}
function endDrag(e, cancel){
  if (!drag) return;
  const d = drag; drag = null;
  if (hot) { hot.classList.remove('drop'); hot = null }
  if (!d.on) return;
  dragEnd = Date.now(); d.gh.remove(); d.el.classList.remove('dragging'); $('rack').classList.remove('sorting');
  if (cancel) return render();
  const g = games.get(curId), t = dropTarget(e.clientX, e.clientY);
  if (d.from === 'rack' && d.ti !== undefined) { moveInRack(d.r, d.ti); return render() }
  if (!g || !t) return render();
  if (t.classList.contains('c')) {
    if (!canMove()) return render();
    const k = +t.dataset.k;
    if (g.board[k] !== '.') return render();
    const here = placed.findIndex(p => p.i === k);
    if (d.from === 'board') {
      const me = placed.find(p => p.i === d.i);
      if (here >= 0) placed[here].i = d.i;
      me.i = k;
    } else {
      if (here >= 0) placed.splice(here, 1);
      if (rk[d.r] === '?') { jPend = { i: k, r: d.r }; $('jo').hidden = false; render(); return }
      placed.push({ i: k, ch: rk[d.r], j: false, r: d.r });
    }
  } else {
    if (d.from === 'board') placed = placed.filter(p => p.i !== d.i);
    else if (t.dataset.r !== undefined) { const r = +t.dataset.r; if (r !== d.r && !placed.some(p => p.r === r)) [rk[d.r], rk[r]] = [rk[r], rk[d.r]] }
  }
  render();
}
document.addEventListener('pointerup', e => endDrag(e, false));
document.addEventListener('pointercancel', e => endDrag(e, true));
document.addEventListener('click', e => { if (Date.now() - dragEnd < 400) { e.stopPropagation(); e.preventDefault() } }, true);
