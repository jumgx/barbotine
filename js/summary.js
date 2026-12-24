// Bilan de fin de partie : tableau et image à partager.
function bilanOf(g){
  return [0, 1].map(k => {
    const pl = (g.log || []).filter(e => e.k === 'play' && e.by === k);
    const sum = pl.reduce((t, e) => t + e.p, 0);
    const top = pl.reduce((m, e) => !m || e.p > m.p ? e : m, null);
    let long = ''; for (const e of pl) for (const w of e.w || []) if (w.length > long.length) long = w;
    const wb = pl.filter(e => e.bm);
    return { n: pl.length, avg: pl.length ? Math.round(sum / pl.length) : 0, top: top ? { w: (top.w || [])[0] || '', p: top.p } : null, long,
      full: pl.filter(e => e.full).length, glaze: pl.filter(e => (e.bon || []).includes('glaze')).length, wod: pl.filter(e => (e.bon || []).includes('wod')).length,
      found: wb.filter(e => e.p >= e.bm.p).length, withBm: wb.length, eff: wb.length ? Math.round(100 * wb.reduce((t, e) => t + e.p, 0) / wb.reduce((t, e) => t + Math.max(e.bm.p, e.p), 0)) : null };
  });
}
function bilanRows(g, i){
  const B = bilanOf(g), o = 1 - i, ks = [i, o];
  const bonus = b => { const x = []; const q = (n, a) => n + a[n > 1 ? 1 : 0]; if (b.full) x.push(q(b.full, TH ? TH.bon.full : L([' fournée', ' fournées'], [' full kiln', ' full kilns']))); if (b.glaze) x.push(q(b.glaze, TH ? TH.bon.sur : L([' four surprise', ' fours surprise'], [' surprise kiln', ' surprise kilns']))); if (b.wod) x.push(b.wod + L(' mot', " word") + (b.wod > 1 ? 's' : '') + L(' du jour', " of the day")); return x.join(', ') || L('aucun', "none") };
  return [
    [L('Score', "Score"), ks.map(k => String(g.scores[k]))],
    [L('Mots posés', "Words played"), ks.map(k => String(B[k].n))],
    [L('Moyenne par coup', "Average per move"), ks.map(k => B[k].avg + L(' pts', " pts"))],
    [L('Coup le plus rentable', "Best-scoring move"), ks.map(k => B[k].top ? B[k].top.w + ' · ' + B[k].top.p + L(' pts', " pts") : '–')],
    [L('Mot le plus long', "Longest word"), ks.map(k => B[k].long || '–')],
    [L('Bonus', "Bonuses"), ks.map(k => bonus(B[k]))],
    [L('Meilleurs coups trouvés', "Best moves found"), ks.map(k => B[k].withBm ? B[k].found + ' / ' + B[k].withBm + ' (' + B[k].eff + L(' % du max)', " % of max)") : '–')]
  ];
}
function bilanHTML(g, i){
  const o = 1 - i;
  return L('<table class="bilan"><thead><tr><th></th><th>Toi</th><th>', "<table class=\"bilan\"><thead><tr><th></th><th>You</th><th>") + esc(g.p[o]) + '</th></tr></thead><tbody>' + bilanRows(g, i).map(([l, v]) => '<tr><th>' + l + '</th><td>' + esc(v[0]) + '</td><td>' + esc(v[1]) + '</td></tr>').join('') + L('</tbody></table><button data-a="share" class="main" style="width:100%;margin-top:10px">Partager le bilan</button>', "</tbody></table><button data-a=\"share\" class=\"main\" style=\"width:100%;margin-top:10px\">Share the summary</button>");
}
async function shareBilan(g, i){
  const C = TH ? TH.img : { bg: '#fffaf2', acc: '#b35437', soft: '#8a6f62', ink: '#3b2118', line: '#ecdccb' }, F1 = TH ? TH.font : 'Figtree';
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const sd = (hist.get(curId) && hist.get(curId).seed) || gameSeed(g), o = 1 - i;
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  x.fillStyle = C.acc; x.fillRect(0, 0, W, 14);
  const F = (w, z) => w + ' ' + z + 'px ' + F1 + ', sans-serif';
  x.fillStyle = C.acc; x.font = F(800, 46); x.textAlign = 'left'; x.fillText('Barbotine', 70, 100);
  x.fillStyle = C.soft; x.font = F(500, 30); x.fillText(L('Bilan de partie · ', "Game summary · ") + new Date(g.updated || Date.now()).toLocaleDateString(LOC), 70, 148);
  try {
    const img = new Image(); const svg = vaseSVG(sd, 260).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    x.drawImage(img, W - 70 - 260, 40, 260, 260 * img.height / img.width || 260);
  } catch (e) {}
  x.fillStyle = C.ink; x.font = F(700, 34); x.fillText(vaseName(sd), 70, 214);
  const res = g.winner === -1 ? L('Égalité', "Draw") : g.p[g.winner] + L(' gagne', ' wins');
  x.font = F(800, 64); x.fillText(res, 70, 300);
  x.font = F(800, 92); x.fillText(g.scores[i] + ' – ' + g.scores[o], 70, 410);
  x.font = F(600, 30); x.fillStyle = C.soft; x.fillText(g.p[i] + '  ·  ' + g.p[o], 70, 456);
  const rows = bilanRows(g, i).slice(1);
  let y = 560; const c1 = 70, c2 = 440, c3 = 760;
  x.font = F(700, 30); x.fillStyle = C.acc; x.fillText(g.p[i], c2, y - 40); x.fillText(g.p[o], c3, y - 40);
  for (const [l, v] of rows) {
    x.strokeStyle = C.line; x.lineWidth = 2; x.beginPath(); x.moveTo(70, y - 26); x.lineTo(W - 70, y - 26); x.stroke();
    x.fillStyle = C.soft; x.font = F(500, 28); x.fillText(l, c1, y + 14);
    x.fillStyle = C.ink;
    const put = (t, px, mw) => { let z = 28; x.font = F(700, z); while (x.measureText(t).width > mw && z > 14) { z--; x.font = F(700, z) } let s2 = t; while (x.measureText(s2).width > mw && s2.length > 3) s2 = s2.slice(0, -2) + '…'; x.fillText(s2, px, y + 14) };
    put(v[0], c2, c3 - c2 - 16); put(v[1], c3, W - 70 - c3);
    y += 96;
  }
  x.fillStyle = TH ? C.soft : '#b8a597'; x.font = F(500, 24); x.fillText(TX('foot', L('Un jeu de lettres à deux, façonné à l\'atelier.', "A word game for two, shaped in the studio.")), 70, H - 60);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'barbotine-bilan.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: L('Barbotine : bilan de partie', "Barbotine: game summary") }); return } } catch (e) { if (e && e.name === 'AbortError') return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'barbotine-bilan.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
