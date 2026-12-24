// Choix du thème personnel, gardé sur l'appareil et avec les badges du pseudo.
// Gardé sur l'appareil, et avec les badges du pseudo pour suivre la joueuse sur ses autres appareils.
const themeLocal = () => ({ id: TM.id, t: +(store.get('barbotine.themeT') || 0), k: store.get('barbotine.themeK') || '' });
function keepTheme(id, t, k){ store.set('barbotine.theme', id); store.set('barbotine.themeT', String(t)); store.set('barbotine.themeK', k) }
async function pushTheme(id, t){
  if (!db || !meK || !myBadges || myBadges.ro) return;
  try { const ref = db.doc(badgeKey(meK)), sn = await ref.get(), d = sn.exists ? sn.data() : { name: me, got: {} }; await ref.set({ ...d, theme: id, themeT: t }); Object.assign(myBadges, { theme: id, themeT: t }) } catch (e) {}
}
function syncTheme(){
  if (!window.BT) return;
  const l = themeLocal(), r = myBadges && myBadges.theme ? { id: myBadges.theme, t: +myBadges.themeT || 0 } : null, other = l.k && l.k !== meK;
  if (r && (other || r.t > l.t)) { keepTheme(r.id, r.t, meK); if (r.id !== TM.id) location.reload(); return }
  if (other) { keepTheme('univ', 0, meK); if (TM.id !== 'univ') location.reload(); return }
  if (l.t && (!r || l.t > r.t)) { store.set('barbotine.themeK', meK); pushTheme(l.id, l.t) }
}
const TLOOK = { ski: ['#d5e8f7', '#14263f', '#b8232c', 'background:#fff;border-radius:18%;box-shadow:0 0 0 1px #3f5f86,inset 0 -2px 0 #cfdeec'], noel: ['#123f2c', '#fff', '#f6c544', 'background:#fffaf0;color:#2a1d18;border-radius:18%;box-shadow:inset 0 -2px 0 #e3d2ad'], potager: ['#e3f1e7', '#22352c', '#c04a33', 'background:#fff;border-radius:18%;box-shadow:0 0 0 1px #4d6b5b,inset 0 -2px 0 #d7e4da'], nature: ['#cfe3df', '#14302f', '#a04a14', 'background:#fff;border-radius:18%;box-shadow:0 0 0 1px #3f6665,inset 0 -2px 0 #d3e0dc'], foot: ['linear-gradient(160deg,#1b2b52,#0a1122)', '#fff', '#e4ff3c', 'background:#f4f7ff;color:#0a1122;border-radius:14%;box-shadow:inset 0 -2px 0 #b9c6e2'], basket: ['linear-gradient(160deg,#3a2560,#120e19)', '#fff', '#ff8a2b', 'background:#fff6ea;color:#17121f;border-radius:14%;box-shadow:inset 0 -2px 0 #e0c39c'], poterie: ['#fffaf2', '#3b2118', '#b35437', 'background:linear-gradient(#fff,#f7efe4);border-radius:22%;box-shadow:0 0 0 1px #7f3a2566,0 1px 2px #3b211866'], chat: ['#eceaea', '#35313d', '#4d4759', 'background:linear-gradient(#fff,#f6f4f1);border-radius:32%;box-shadow:0 0 0 1px #8d8791,inset 0 -2px 0 #dcd8d6'], univ: ['#fdfcf8', '#17223c', '#1b2c4f', 'background:linear-gradient(#fffef8,#f1e9d0);border-radius:16%;box-shadow:0 0 0 1px #b9a97a99,inset 0 -2px 0 #dccfa8'] };
const thArt = (id, w) => id === 'poterie' ? potSVG('barbotine', w) : TM.art[id](w), CK = '<span class="ck" aria-hidden="true">✓</span>';
const thVars = id => { const [b, i, a] = TLOOK[id]; return '--tb:' + b + ';--ti:' + i + ';--ta:' + a };
function openTheme(){
  $('thList').innerHTML = TM.list.map(t => { const on = t.id === TM.id; return '<button type="button" class="tho" aria-pressed="' + on + '" data-th="' + t.id + '" style="' + thVars(t.id) + '"><span class="ar" aria-hidden="true">' + thArt(t.id, 68) + '</span><span class="nm">' + t.n + '</span><span class="tl" aria-hidden="true">' + [...L('MOT', 'ABC')].map(c => '<i style="' + TLOOK[t.id][3] + '">' + c + '</i>').join('') + '</span><span class="ds">' + t.d + '</span>' + (on ? CK : '') + '</button>' }).join('');
  $('thOv').hidden = false; const c = $('thList').querySelector('[aria-pressed=true]'); if (c) c.focus({ preventScroll: true });
}
$('thBtn').hidden = $('thLink').hidden = !window.BT;
$('thBtn').addEventListener('click', openTheme); $('thLink').addEventListener('click', openTheme);
$('thClose').addEventListener('click', () => $('thOv').hidden = true);
$('thOv').addEventListener('click', e => { if (e.target.id === 'thOv') $('thOv').hidden = true });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('thOv').hidden = true });
async function chooseTheme(e){
  const b = e.target.closest('[data-th]'); if (!b) return; const id = b.dataset.th;
  if (id === TM.id) { $('thOv').hidden = true; return }
  const t = Date.now(); keepTheme(id, t, meK); b.parentNode.querySelectorAll('[data-th]').forEach(x => { x.disabled = true; x.setAttribute('aria-pressed', x === b) });
  await Promise.race([pushTheme(id, t), new Promise(r => setTimeout(r, 1200))]); location.reload();
}
$('thList').addEventListener('click', chooseTheme);
if (TH) {
  $('logo').querySelector('svg').outerHTML = TH.logo;
  $('loginArt').innerHTML = TH.login; $('loginArt').hidden = false;
  document.querySelector('.hero').insertAdjacentHTML('beforeend', TH.hero);
  if (TH.peek) $('gTop').insertAdjacentHTML('beforeend', '<div class="peek" aria-hidden="true">' + TH.peek + '</div>');
}
