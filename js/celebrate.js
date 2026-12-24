// Fêtes : grand coup, sept tuiles, four surprise, nouveau badge ; et meilleur coup montré sur le plateau.
// ---------- gamification : fêtes, four surprise, badges, vases, réactions ----------
// --- fêtes ---
const CELE = TH ? TH.cele : [
  { min: 20, t: [L('Belle pièce !', "Lovely piece!"), L('Joli tournage !', "Nice throwing!"), L('Ça prend forme !', "It's taking shape!"), L('Bien centré !', "Well centred!")], s: [L("L'argile t'obéit.", "The clay obeys you."), L('Les mains sont sûres aujourd\'hui.', "Steady hands today."), L('Une forme qui promet.', "A promising shape.")] },
  { min: 40, t: [L('Sortie de four parfaite !', "Perfect firing!"), L('Émail impeccable !', "Flawless glaze!"), L('Une pièce de vitrine !', "A showcase piece!")], s: [L('Pas une bulle, pas une fêlure.', "Not a bubble, not a crack."), L('Le four a rendu le meilleur.', "The kiln gave its best."), L("Tout l'atelier s'arrête pour regarder.", "The whole studio stops to look.")] },
  { min: 60, t: [L("Chef-d'œuvre de l'atelier !", "Studio masterpiece!"), L("Digne d'un musée !", "Museum-worthy!"), L('Le four en tremble encore !', "The kiln is still shaking!")], s: [L("On en parlera longtemps à l'atelier.", "The studio will talk about it for ages."), L('Une pièce unique, signée de ta main.', "A one-of-a-kind piece, signed by your hand."), L('Le tour tourne encore de plaisir.', "The wheel is still spinning with joy.")] }
];
const pick = a => a[Math.floor(Math.random() * a.length)];
function confetti(n){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
  const dpr = devicePixelRatio || 1, W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
  const cols = TH ? TH.conf.cols : ['#86b9ad', '#5fa3ab', '#d9a441', '#b35437', '#efe6d8', '#7d93b8', '#a86f8c'];
  const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * 80, y: H * .42, vx: (Math.random() - .5) * 11, vy: -6 - Math.random() * 9, r: Math.random() * 6.3, vr: (Math.random() - .5) * .3, s: 5 + Math.random() * 7, c: pick(cols), k: Math.floor(Math.random() * 3) }));
  const t0 = performance.now();
  (function f(t){
    const el = t - t0; x.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - el / 2600); x.fillStyle = p.c; if (TH) { TH.conf.draw(x, p); x.restore(); continue } x.beginPath(); if (p.k === 0) { x.moveTo(-p.s / 2, -p.s / 3); x.lineTo(p.s / 2, -p.s / 2); x.lineTo(p.s / 3, p.s / 2); x.lineTo(-p.s / 2, p.s / 3) } else if (p.k === 1) x.ellipse(0, 0, p.s / 2, p.s / 3, 0, 0, 7); else { x.moveTo(0, -p.s / 2); x.lineTo(p.s / 2, p.s / 2); x.lineTo(-p.s / 2, p.s / 3) } x.fill(); x.restore() }
    if (el < 2700) requestAnimationFrame(f); else c.remove();
  })(t0);
}
let celeT = 0;
function showCele(title, sub, pts, level, extra){
  const el = $('cele');
  const full = level === 4;
  el.innerHTML = (TH ? '<div class="cele-card' + (full ? ' full' : '') + '"><div class="art" aria-hidden="true">' + TH.cele1(level, full) + '</div>' : '<div class="cele-card"><div class="wheel" aria-hidden="true"><svg viewBox="0 0 64 64" width="64" height="64"><ellipse cx="32" cy="50" rx="27" ry="7" fill="#b35437"/><ellipse cx="32" cy="47" rx="27" ry="7" fill="#d4785a"/><path d="M22 46c0-9 3-13 3-20s-3-8-3-12h20c0 4-3 5-3 12s3 11 3 20z" fill="' + pick(['#86b9ad', '#d9a441', '#5fa3ab', '#efe6d8']) + '" stroke="#3b2118" stroke-opacity=".2"/></svg></div>') +
    '<div class="cele-t">' + esc(title) + '</div>' + (pts ? '<div class="cele-p">+' + pts + L(' pts</div>', " pts</div>") : '') + '<div class="cele-s">' + esc(sub) + '</div>' + (extra || '') + (full && TM.id === 'univ' ? '<div class="dipl"><div><span>' + L('Décerné à', 'Awarded to') + '</span><b>' + esc(me) + '</b></div>' + TM.seal + '</div>' : '') + '</div>';
  el.hidden = false; el.classList.remove('lv1', 'lv2', 'lv3', 'lv4'); el.classList.add('lv' + level);
  confetti(30 + level * 35); fanfare(level);
  buzz(level > 2 ? [80, 40, 80, 40, 160] : [60, 40, 90]);
  clearTimeout(celeT); celeT = setTimeout(() => el.hidden = true, 3400);
}
// Montre un instant sur le plateau où se plaçait le meilleur coup, puis le retire.
let ghost = null, ghostT = 0;
function showGhost(id, tiles, ms = 6000){
  clearTimeout(ghostT); ghost = { id, tiles: new Map(tiles.map(t => [t.i, t])) }; render();
  const b = document.querySelector('#board .c .t.bmg'); if (b) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  ghostT = setTimeout(() => { ghost = null; render() }, ms);
}
function hideGhost(){ clearTimeout(ghostT); ghost = null; render() }
function revealBest(c){
  if (c.bm && c.bm.t && c.bm.p > c.pts && curId === c.id) showGhost(c.id, c.bm.t, 10000);
  if (!c.bm) return;
  if (c.bm.p <= c.pts) banner(L("C'était le meilleur coup possible avec ton chevalet. Bravo !", "That was the best possible move with your rack. Well done!"), 5000);
  else banner(L('Meilleur coup possible : ', "Best possible move: ") + c.bm.w + L(' pour ', " for ") + c.bm.p + L(' pts (toi : ', " pts (you: ") + c.pts + L('). Il apparaît en violet sur le plateau.', "). It appears in purple on the board."), 5000);
}
function celebrate(c){
  const bon = (c.bon || []).includes('glaze') ? '<div class="cele-b">✦ ' + TX('surprise', L('Four surprise', 'Surprise kiln')) + L(' : +', ': +') + GLAZE_PTS + '</div>' : '';
  if (c.full) return showCele(TX('fullT', L('Fournée complète !', "Full kiln!")), TX('fullS', L('Les 7 tuiles d\'un coup : le four est plein à craquer.', "All 7 tiles at once: the kiln is packed full.")), c.pts, 4, bon);
  let lv = 0; CELE.forEach((x, k) => { if (c.pts >= x.min) lv = k + 1 });
  if (lv) { const x = CELE[lv - 1]; return showCele(pick(x.t), pick(x.s), c.pts, lv, bon) }
  if (bon) showCele(TX('surpriseT', L('Four surprise !', "Surprise kiln!")), TX('surpriseS', L('Tu as trouvé la case émaillée.', "You found the glazed square.")), c.pts, 1, bon);
}
