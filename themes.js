// Thèmes de Barbotine : université (par défaut), poterie (d'origine), chat, foot, basket. Chaque joueuse choisit le sien ; le jeu est identique.
// Chargé dans <head> : pose data-theme avant l'affichage. Sans ce fichier, le jeu reste en poterie.
(() => {
const get = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
const EN = get('barbotine.lang') === 'en', L = (fr, en) => EN ? en : fr;
// Sans choix explicite (ou remis à zéro, themeT = 0), c'est l'université.
const saved = get('barbotine.theme'), TH = ['chat', 'foot', 'basket'].includes(saved) || (saved === 'poterie' && get('barbotine.themeT') !== '0') ? saved : 'univ';
document.documentElement.dataset.theme = TH;
const META = { foot: ['#070c18', 'Barlow+Condensed:ital,wght@1,800;1,900&family=Barlow:wght@400;500;600;700;800'], basket: ['#0c0a11', 'Anton&family=Rubik:wght@400;500;600;700;800'], chat: ['#eceaea', 'M+PLUS+Rounded+1c:wght@500;700;800;900'], univ: ['#1b2c4f', 'Libre+Baskerville:wght@400;700&family=Libre+Franklin:wght@400;500;600;700;800'] }[TH];
if (META) {
  document.querySelector('meta[name=theme-color]').content = META[0];
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + META[1] + '&display=swap'; document.head.appendChild(l);
}
const hash = s => { let h = 2166136261; for (const c of String(s || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 } return h };
const up = s => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- dessins : chats ----------
const HEAD = 'M20 48Q20 38 23 33L22 9Q23 3 29 6L46 18Q60 15 74 18L91 6Q97 3 98 9L97 33Q100 38 100 48C100 68 82 78 60 78S20 68 20 48Z';
const COATS = [
  { fur: '#ffffff', pat: 'calico', patc: '#f2a65a', d: L('chaton écaille', 'calico kitten'), names: ['Praline', 'Confetti', 'Noisette', 'Mosaïque'] },
  { fur: '#4b3b4d', edge: '#2f2231', pat: 'tux', d: L('chaton noir et blanc', 'tuxedo kitten'), names: ['Réglisse', 'Figaro', 'Minuit', 'Domino'] },
  { fur: '#ffc27a', edge: '#6b3b18', pat: 'tabby', patc: '#d97a2b', belly: '#fff1dc', d: L('chaton roux', 'ginger kitten'), names: ['Caramel', 'Abricot', 'Biscuit', 'Safran'] },
  { fur: '#fff3e2', edge: '#4f3a34', pat: 'siam', patc: '#8a6656', d: L('chaton siamois', 'siamese kitten'), names: ['Moka', 'Vanille', 'Sésame', 'Chicorée'] },
  { fur: '#cfd3df', edge: '#454a60', pat: 'tabby', patc: '#8b92aa', d: L('chaton gris', 'grey kitten'), names: ['Brume', 'Galet', 'Plume', 'Orage'] },
  { fur: '#ffffff', d: L('chaton blanc', 'white kitten'), names: ['Flocon', 'Coton', 'Meringue', 'Nuage'] },
  { fur: '#c9a07a', edge: '#4d3420', pat: 'tabby', patc: '#80573a', belly: '#f6e6d3', d: L('chaton brun', 'brown kitten'), names: ['Cannelle', 'Châtaigne', 'Cookie', 'Truffe'] }
];
function cat(w, k = 0, { eyes = 'open', acc = '', tail = true, head = false } = {}){
  const { fur, edge = '#453e4c', pat = '', patc, belly = '#fff' } = COATS[k], dark = fur === '#4b3b4d', ln = dark ? '#ffe08a' : edge, id = 'k' + k + 'w' + w; // id stable (rendu en cache), largeur propre à chaque emplacement
  const P = { calico: `<path d="M18 8h30l-2 26q-16 10-30 2z" fill="${patc}"/><path d="M78 6h28v34q-20 4-26-12z" fill="#6b5668"/>`, tux: '<path d="M60 30q-16 24-26 50h52q-10-26-26-50z" fill="#fff"/>',
    tabby: `<path d="M54 14v14M60 12v18M66 14v14M20 46h11M20 54h10M100 46h-11M100 54h-10" stroke="${patc}" stroke-width="4.5" stroke-linecap="round"/>`,
    siam: `<path d="M20 0h26v22l-26 18zM74 0h26v40L74 22z" fill="${patc}"/><ellipse cx="60" cy="56" rx="22" ry="17" fill="${patc}" opacity=".55"/>` }[pat] || '';
  const arc = d => `<path d="${d}" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`;
  const E = eyes === 'happy' ? arc('M36 51q6-8 12 0M72 51q6-8 12 0') : eyes === 'sleep' ? arc('M36 49q6 6 12 0M72 49q6 6 12 0')
    : `<g fill="${ln}"><circle cx="42" cy="50" r="4.6"/><circle cx="78" cy="50" r="4.6"/></g><g fill="${dark ? '#2f2231' : '#fff'}"><circle cx="43.6" cy="48.3" r="1.6"/><circle cx="79.6" cy="48.3" r="1.6"/></g>`;
  const T = 'M90 104q22 2 20-16-1-12-10-10', tc = pat === 'siam' ? patc : fur;
  const body = head ? '' : (tail ? `<g fill="none" stroke-linecap="round"><path d="${T}" stroke="${edge}" stroke-width="13"/><path d="${T}" stroke="${tc}" stroke-width="8.4"/></g>` : '') +
    `<path d="M27 113C20 84 38 66 60 66s40 18 33 47q-1 3-5 3H32q-4 0-5-3z" fill="${fur}" stroke="${edge}" stroke-width="2.6"/><ellipse cx="60" cy="102" rx="17" ry="13" fill="${belly}"/><path d="M42 116v-7q6-6 12 0v7M66 116v-7q6-6 12 0v7" fill="${fur}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"/>`;
  return `<svg width="${w}" height="${Math.round(w * (head ? 82 / 92 : 120 / 112))}" viewBox="${head ? '14 0 92 82' : '8 0 112 120'}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${HEAD}"/></clipPath></defs>${body}<g clip-path="url(#${id})"><path d="M0 0h120v90H0z" fill="${fur}"/>${P}</g><path d="M28 13l11 8-11 9zM92 13l-11 8 11 9z" fill="#f6c9b4"/><path d="${HEAD}" fill="none" stroke="${edge}" stroke-width="2.8" stroke-linejoin="round"/>${E}<g fill="#f7b79c" opacity=".8"><ellipse cx="33" cy="60" rx="6" ry="3.8"/><ellipse cx="87" cy="60" rx="6" ry="3.8"/></g><path d="M57.6 55.5h4.8l-2.4 2.6z" fill="#b9674a"/><path d="M53 59q3.5 4.5 7 0 3.5 4.5 7 0" fill="none" stroke="${edge}" stroke-width="2.2" stroke-linecap="round"/>${acc}</svg>`;
}
const bow = (c = '#d9782d', d = '#a8540f') => `<g transform="translate(88 14) rotate(18)"><path d="M0 0L-13-8v16zM0 0L13-8v16z" fill="${c}"/><circle r="4" fill="${d}"/></g>`;
const bell = (c = '#d9782d') => `<path d="M38 76q22 9 44 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="84" r="5.5" fill="#ffd166" stroke="#a86f00" stroke-width="1.6"/>`;
const NOCAT = '<svg width="52" height="56" viewBox="8 0 104 120" aria-hidden="true"><path d="M20 48Q20 38 23 33L22 9Q23 3 29 6L46 18Q60 15 74 18L91 6Q97 3 98 9L97 33Q100 38 100 48C100 60 94 68 86 72 94 82 95 98 92 112H28C25 98 26 82 34 72 26 68 20 60 20 48Z" fill="none" stroke="#8d8791" stroke-width="3" stroke-dasharray="6 6"/></svg>';
const PAWP = '<ellipse cx="20" cy="27" rx="10" ry="8.5"/><ellipse cx="7.5" cy="18" rx="4" ry="5.4"/><ellipse cx="15" cy="10" rx="4.2" ry="5.8"/><ellipse cx="25" cy="10" rx="4.2" ry="5.8"/><ellipse cx="32.5" cy="18" rx="4" ry="5.4"/>';
const FISH = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 20q10-12 22-3l8-6v18l-8-6q-12 9-22-3z" fill="#fff" stroke="#1f6d74" stroke-width="2.6" stroke-linejoin="round"/><circle cx="13" cy="18.5" r="2" fill="#1f6d74"/></svg>';
function kitten(r){
  const k = Math.floor(r() * COATS.length), n = Math.floor(r() * 4), e = ['open', 'open', 'happy', 'sleep'][Math.floor(r() * 4)];
  const c = [['#d9782d', '#a8540f'], ['#23755a', '#15503c'], ['#3b6fb5', '#1b417f'], ['#c9a227', '#7d6000']][Math.floor(r() * 4)], a = Math.floor(r() * 4);
  return { k, name: COATS[k].names[n] + ', ' + COATS[k].d, o: { eyes: e, acc: (a & 1 ? bow(...c) : '') + (a & 2 ? bell(c[0]) : '') } };
}

// ---------- dessins : livres ----------
const SP = [['#8c2438', '#e2c77d'], ['#1b2c4f', '#e2c77d'], ['#2f5a46', '#eadfb8'], ['#b98a2e', '#3a2a06'], ['#5d6f92', '#f4efdf'], ['#eee5cc', '#8c2438'], ['#6b4a35', '#eadfb8']];
const STAR = 'M20 3l4.6 11.7L37 15.5l-9.7 7.8 3.3 12.2L20 28.6 9.4 35.5l3.3-12.2L3 15.5l12.4-.8z';
const QM = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${STAR}" fill="#c9a24b" stroke="#6d5315" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function crest(w){ return `<svg width="${w}" height="${Math.round(w * 1.15)}" viewBox="0 0 80 92" aria-hidden="true"><path d="M6 6h68v40q0 28-34 42Q6 74 6 46z" fill="#1b2c4f" stroke="#c9a24b" stroke-width="4"/><path d="M6 6h68v18H6z" fill="#8c2438"/><path d="M6 24h68" stroke="#c9a24b" stroke-width="3"/><path d="M40 40q-10-7-24-4v24q14-3 24 4 10-7 24-4V36q-14-3-24 4z" fill="#fbfaf5"/><path d="M40 40v24M21 43q8-1 14 2M21 50q8-1 14 2M59 43q-8-1-14 2M59 50q-8-1-14 2" stroke="#1b2c4f" stroke-width="2" fill="none"/><path d="M20 15h8M36 15h8M52 15h8" stroke="#c9a24b" stroke-width="4" stroke-linecap="round"/></svg>` }
function spine(x, h, w, hp, ci, st){
  const [c, g] = SP[ci], bh = h * hp, y = h - bh;
  const d = st === 0 ? `<path d="M${x} ${y + 9}h${w}M${x} ${y + 13}h${w}M${x} ${h - 10}h${w}" stroke="${g}" stroke-width="1.6"/>`
    : st === 1 ? `<rect x="${x + w * .2}" y="${y + bh * .2}" width="${w * .6}" height="${bh * .24}" fill="${g}"/><path d="M${x} ${y + bh * .62}h${w}M${x} ${y + bh * .68}h${w}M${x} ${h - 9}h${w}" stroke="${g}" stroke-width="1.4"/>`
    : st === 2 ? `<path d="M${x + w / 2} ${y + 12}V${y + bh * .6}" stroke="${g}" stroke-width="${Math.max(2, w * .16)}"/><circle cx="${x + w / 2}" cy="${h - 14}" r="${w * .2}" fill="${g}"/>`
    : [.12, .32, .52, .72, .92].map(k => `<path d="M${x} ${y + bh * k}h${w}" stroke="${g}" stroke-width="2.4"/>`).join('');
  return `<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="1.5" fill="${c}"/><path d="M${x + w} ${y}v${bh}h${-w * .22}v${-bh}z" fill="#000" opacity=".16"/>${d}`;
}
const book1 = (k, w = 32, h = 58) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${spine(0, h, w, 1 - .05 * (k % 3), k % 7, (k * 2 + 1) % 4)}</svg>`;
const NOBOOK = '<svg width="32" height="58" viewBox="0 0 32 58" aria-hidden="true"><path d="M2 58V5h28v53" fill="none" stroke="#8b8f9c" stroke-width="2" stroke-dasharray="5 5"/></svg>';
// Rayonnage continu, assez long pour les grands écrans (coupé à droite sur téléphone).
function shelfRow(h){
  let s = 5, x = 0, o = '', last = -1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  while (x < 1500) { const w = [14, 18, 22, 26, 30][Math.floor(r() * 5)]; let c = Math.floor(r() * 7); if (c === last || c === 1) c = (c + 2) % 7; if (c === last) c = (c + 3) % 7; last = c; o += spine(x, h, w, [.7, .78, .86, .94, 1][Math.floor(r() * 5)], c, Math.floor(r() * 4)); x += w + 1 }
  return `<svg width="1500" height="${h}" viewBox="0 0 1500 ${h}" aria-hidden="true" style="display:block">${o}</svg>`;
}
const SEAL = '<svg width="58" height="75" viewBox="0 0 74 96" aria-hidden="true"><path d="M22 52l-8 40 14-8 8 10 4-40zM52 52l8 40-14-8-8 10-4-40z" fill="#6d1a2b"/><path d="M37 2l8 6 10-2 4 9 10 4-1 10 6 8-6 8 1 10-10 4-4 9-10-2-8 6-8-6-10 2-4-9-10-4 1-10-6-8 6-8-1-10 10-4 4-9 10 2z" fill="#8c2438"/><circle cx="37" cy="37" r="21" fill="none" stroke="#d98b97" stroke-width="1.8"/><path d="M37 30q-6-4-14-2v14q8-2 14 2 6-4 14-2V28q-8-2-14 2zM37 30v14" fill="none" stroke="#f7dfe2" stroke-width="2.2" stroke-linejoin="round"/></svg>';
const KIND = [L('Recueil', 'Anthology'), 'Atlas', L('Manuel', 'Handbook'), L('Lexique', 'Lexicon'), L('Chronique', 'Chronicle'), L('Théorie', 'Theory'), L('Histoire', 'History'), L('Traité', 'Book')];
const EMB = [
  [L('des étoiles', 'of stars'), g => `<path d="${STAR}" fill="${g}"/>`],
  [L('de la lune', 'of the moon'), g => `<path d="M27 5a16 16 0 1 0 8 22A14 14 0 0 1 27 5z" fill="${g}"/>`],
  [L('des feuilles', 'of leaves'), g => `<path d="M20 3q15 12 0 30Q5 15 20 3z" fill="${g}"/><path d="M20 14v24" stroke="${g}" stroke-width="2.5" stroke-linecap="round"/>`],
  [L('du soleil', 'of the sun'), g => `<circle cx="20" cy="20" r="8" fill="${g}"/><path d="M20 2v6M20 32v6M2 20h6M32 20h6M7 7l4.5 4.5M28.5 28.5L33 33M33 7l-4.5 4.5M11.5 28.5L7 33" stroke="${g}" stroke-width="2.8" stroke-linecap="round"/>`],
  [L('des clés', 'of keys'), g => `<g fill="none" stroke="${g}" stroke-width="3.5" stroke-linecap="round"><circle cx="20" cy="10" r="6.5"/><path d="M20 17v20M20 30h7M20 36h5"/></g>`],
  [L('des vagues', 'of waves'), g => `<path d="M3 13q8.5-9 17 0t17 0M3 22q8.5-9 17 0t17 0M3 31q8.5-9 17 0t17 0" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`]
];
function tome(r){ return { t: Math.floor(r() * KIND.length), e: Math.floor(r() * EMB.length), c: Math.floor(r() * SP.length), w: 74 + r() * 20, h: 108 + r() * 24, f: Math.floor(r() * 3), rb: r() < .5 } }
function tomeSVG(b, w){
  const [c, g] = SP[b.c], x = 60 - b.w / 2 - 3, y = 143 - b.h, W = b.w, H = b.h, m = 17;
  const fr = [`<rect x="${x + m}" y="${y + 7}" width="${W - m - 7}" height="${H - 14}" fill="none" stroke="${g}" stroke-width="2"/>`,
    `<rect x="${x + m}" y="${y + 7}" width="${W - m - 7}" height="${H - 14}" fill="none" stroke="${g}" stroke-width="1.2"/><rect x="${x + m + 4}" y="${y + 11}" width="${W - m - 15}" height="${H - 22}" fill="none" stroke="${g}" stroke-width="1.2"/>`,
    `<path d="M${x + m} ${y + 12}h${W - m - 7}M${x + m} ${y + 17}h${W - m - 7}M${x + m} ${y + H - 12}h${W - m - 7}M${x + m} ${y + H - 17}h${W - m - 7}" stroke="${g}" stroke-width="1.8"/>`][b.f];
  const cx = x + m + (W - m - 7) / 2;
  return `<svg width="${w}" height="${Math.round(w * 150 / 120)}" viewBox="0 0 120 150" aria-hidden="true"><ellipse cx="62" cy="144" rx="${W / 2 + 10}" ry="4" fill="#17223c" opacity=".14"/>${b.rb ? `<path d="M${x + W - 18} ${y + H - 4}v13l4-4 4 4v-13z" fill="#8c2438"/>` : ''}<path d="M${x + 4} ${y + 4}h${W + 1}v${H - 7}h${-W - 1}z" fill="#f6efd9" stroke="#b7a77a" stroke-width="1"/><rect x="${x}" y="${y}" width="${W}" height="${H - 5}" rx="2.5" fill="${c}"/><path d="M${x} ${y}h11v${H - 5}h-11z" fill="#000" opacity=".2"/>${fr}<g transform="translate(${cx - 17} ${y + H * .26}) scale(.85)">${EMB[b.e][1](g)}</g><path d="M${cx - 15} ${y + H * .68}h30M${cx - 9} ${y + H * .74}h18" stroke="${g}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

// ---------- dessins : foot et basket ----------
const poly = (cx, cy, r, a0) => Array.from({ length: 5 }, (_, i) => { const a = (a0 + i * 72) * Math.PI / 180; return (cx + r * Math.sin(a)).toFixed(1) + ' ' + (cy - r * Math.cos(a)).toFixed(1) }).join('L');
const ball = w => { const id = 'fb' + w; let o = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180, q = r => (50 + r * Math.sin(a)).toFixed(1) + ' ' + (50 - r * Math.cos(a)).toFixed(1); o += `<path d="M${q(16)}L${q(33)}"/><path d="M${poly(50 + 45 * Math.sin(a), 50 - 45 * Math.cos(a), 15, i * 72 + 180)}Z" fill="#1c2b22"/>` } return `<svg width="${w}" height="${w}" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="45"/></clipPath></defs><circle cx="50" cy="50" r="45" fill="#fff"/><g clip-path="url(#${id})" stroke="#1c2b22" stroke-width="3"><path d="M${poly(50, 50, 16, 0)}Z" fill="#1c2b22"/>${o}</g><circle cx="50" cy="50" r="45" fill="none" stroke="#1c2b22" stroke-width="4"/></svg>` };
const hoopBall = w => `<svg width="${w}" height="${w}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" fill="#e87a30"/><path d="M50 5v90M5 50h90M18 18q24 32 0 64M82 18q-24 32 0 64" fill="none" stroke="#1f1b25" stroke-width="4"/><circle cx="50" cy="50" r="45" fill="none" stroke="#1f1b25" stroke-width="4"/></svg>`;
const INKS = [['#c8323a', L('rouge', 'red')], ['#1f5fae', L('bleu', 'blue')], ['#23804a', L('vert', 'green')], ['#f0b429', L('jaune', 'yellow')], ['#6b3fa0', L('violet', 'purple')], ['#e2682a', L('orange', 'orange')], ['#1d2b3a', L('noir', 'black')], ['#f7f7f2', L('blanc', 'white')], ['#6cb8e6', L('ciel', 'sky blue')]];
const light = c => ['#f0b429', '#f7f7f2', '#6cb8e6'].includes(c);
const PATS = [[L('uni', 'plain'), () => ''], [L('rayé', 'striped'), c => `<path d="M38 0h10v120H38zM56 0h9v120h-9zM73 0h10v120H73z" fill="${c}"/>`], [L('cerclé', 'hooped'), c => `<path d="M0 40h120v13H0zM0 66h120v13H0zM0 92h120v13H0z" fill="${c}"/>`], [L('mi-parti', 'halved'), c => `<path d="M60 0h60v120H60z" fill="${c}"/>`], [L('à écharpe', 'sashed'), c => `<path d="M18 22L38 8l66 84-16 24z" fill="${c}"/>`]];
const SHIRT = 'M40 10L14 24 3 54l21 8 5-10v60h62V52l5 10 21-8-11-30-26-14Q60 26 40 10z', TANK = 'M36 8h11q13 28 26 0h11q0 32 14 40v64H22V48Q36 40 36 8z';
function kit(w, d, a, b, pat, num, key = ''){ const id = 'mt' + key + w + a + b + pat + (d === TANK ? 't' : ''), A = INKS[a][0], B = INKS[b][0], n = pat === 0 ? B : light(A) || light(B) ? '#1d2b3a' : '#fff'; return `<svg width="${w}" height="${w}" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${A}"/><g clip-path="url(#${id})">${PATS[pat][1](B)}<path d="M${d === TANK ? '47 8q13 28 26 0' : '40 10q20 16 40 0'}" fill="none" stroke="${B}" stroke-width="7"/></g>${pat && num !== '' ? `<rect x="38" y="51" width="44" height="42" rx="8" fill="${n === '#fff' ? '#1d2b3a' : '#fff'}"/>` : ''}<text x="60" y="85" text-anchor="middle" font-family="Barlow Condensed,Rubik,Arial,sans-serif" font-size="38" font-weight="800" fill="${n}">${num}</text><path d="${d}" fill="none" stroke="#1d2b3a" stroke-width="3" stroke-linejoin="round"/></svg>` }
const shirtOf = r => { const a = Math.floor(r() * INKS.length); let b = Math.floor(r() * INKS.length); if (b === a) b = (a + 4) % INKS.length; const p = Math.floor(r() * PATS.length), n = 1 + Math.floor(r() * 23); const nt = 76 + Math.floor(r() * 24), sk = Math.floor(r() * 5), hr = Math.floor(r() * 4); return { a, b, p, n, nt, sk, hr, name: L('Maillot ' + (p ? PATS[p][0] + ' ' : '') + INKS[a][1] + ' et ' + INKS[b][1] + ', n° ' + n, up(INKS[a][1]) + ' and ' + INKS[b][1] + (p ? ' ' + PATS[p][0] : '') + ' shirt, no. ' + n) } };
function shoe(w, a, b, hi, deco){ const A = INKS[a][0], B = INKS[b][0], t = hi ? 20 : 42, u = `M12 80V${t + 8}q0-8 8-8h${hi ? 32 : 30}q3 ${hi ? 18 : 6} 10 ${hi ? 24 : 12}q16 10 34 12 18 3 18 24z`;
  const m = deco === 0 ? `<path d="M34 78l14-20 9 0-10 20z" fill="${B}"/>` : deco === 1 ? `<g fill="${B}"><circle cx="34" cy="66" r="5"/><circle cx="48" cy="69" r="4"/><circle cx="60" cy="72" r="3"/></g>` : `<path d="M12 62h30l12 8H12z" fill="${B}"/>`;
  return `<svg width="${w}" height="${Math.round(w * .82)}" viewBox="0 0 122 100" aria-hidden="true"><ellipse cx="62" cy="95" rx="54" ry="4" fill="#1f1b25" opacity=".14"/><path d="${u}" fill="${A}"/>${m}<path d="M92 57q20 3 20 23H86q-3-14 6-23z" fill="${B}"/><path d="${u}" fill="none" stroke="#1f1b25" stroke-width="3" stroke-linejoin="round"/><path d="M${hi ? 47 : 50} ${hi ? 32 : 50}l12-4M${hi ? 51 : 57} ${hi ? 42 : 55}l12-5M60 ${hi ? 51 : 60}l12-6" stroke="${light(A) ? '#1f1b25' : '#fff'}" stroke-width="3.5" stroke-linecap="round"/><path d="M8 78h106q4 0 4 5 0 9-10 9H16q-9 0-9-9 0-5 1-5z" fill="#fffdf8" stroke="#1f1b25" stroke-width="3" stroke-linejoin="round"/><path d="M12 85h102" stroke="${B}" stroke-width="3"/></svg>` }
const shoeOf = r => { const a = Math.floor(r() * INKS.length); let b = Math.floor(r() * INKS.length); if (b === a) b = (a + 4) % INKS.length; const hi = r() < .6, d = Math.floor(r() * 3); const nt = 76 + Math.floor(r() * 24); return { a, b, hi, d, nt, name: L('Baskets ' + (hi ? 'montantes ' : 'basses ') + INKS[a][1] + ' et ' + INKS[b][1], up(INKS[a][1]) + ' and ' + INKS[b][1] + (hi ? ' high-tops' : ' low-tops')) } };
const CUPC = [['#e0b13a', '#8a6412'], ['#c3c9d1', '#69737f'], ['#c98a55', '#7a4a20']], CUPS = ['M20 8h36q0 34-18 38Q20 42 20 8z', 'M22 6h32l-4 24q-2 14-12 16-10-2-12-16z', 'M16 14h44q-2 30-22 32Q18 44 16 14z', 'M26 6h24v26q0 12-12 14-12-2-12-14z'];
const cup = (w, k) => { const [c, d] = CUPC[k % 3]; return `<svg width="${w}" height="${Math.round(w * 74 / 76)}" viewBox="0 0 76 74" aria-hidden="true"><path d="M21 14H9q0 18 16 20M55 14h12q0 18-16 20" fill="none" stroke="${d}" stroke-width="4"/><path d="M34 44h8v12h-8z" fill="${d}"/><path d="M22 56h32v6H22z" fill="${c}" stroke="${d}" stroke-width="2"/><path d="M17 62h42v10H17z" fill="#1c2b22"/><path d="${CUPS[(k >> 1) % 4]}" fill="${c}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/>${k % 2 ? `<path transform="translate(28 14) scale(.5)" d="${STAR}" fill="#fff"/>` : '<path d="M29 14q1 16 7 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'}</svg>` };
const HOOP = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 14l5 21h12l5-21M14 14l9 21M26 14l-9 21M11 24h18" fill="none" stroke="#17121f" stroke-width="1.8"/><ellipse cx="20" cy="12" rx="14" ry="4.5" fill="none" stroke="#8a1c00" stroke-width="3.5"/></svg>';

// ---------- foot et basket, ambiance jeu vidéo : cartes à collectionner, stade et salle (dessins originaux, sans club ni marque) ----------
const at = (svg, x, y) => svg.replace('<svg ', `<svg x="${x}" y="${y}" `);
const MET = [['#f7d774', '#d9a62e', '#8c5f10'], ['#e6ecf5', '#a9b5c7', '#5b677a'], ['#e8ab7c', '#b8713f', '#6b3a18'], ['#7df5d8', '#7a5cff', '#2a1a78']]; // or, argent, bronze, spéciale
const tier = n => n > 93 ? 3 : n > 86 ? 0 : n > 80 ? 1 : 2;
const SHIELD = 'M50 3L62 10 94 7V102Q92 116 50 131 8 116 6 102V7L38 10Z';
const SKIN = ['#f3cba6', '#d9a173', '#b57a4b', '#8a5632', '#5e3820'], HAIR = ['#2a1c17', '#6b3f22', '#d9a441', '#a8431f'];
const card = (w, t, body, dark) => { const [a, b, c] = MET[t]; return `<svg width="${w}" height="${Math.round(w * 1.34)}" viewBox="0 0 100 134" aria-hidden="true"><path d="${SHIELD}" fill="${b}"/><path d="M50 3L62 10 94 7V40L6 92V7L38 10Z" fill="${a}"/><path d="M94 40V56L6 102V92Z" fill="#fff" opacity=".28"/>${dark ? '<path d="M50 14L60 19 87 17V99Q84 109 50 121 16 109 13 99V17L40 19Z" fill="#0b1326"/><path d="M87 17V44L13 88V17L40 19 50 14 60 19Z" fill="#1c2b50"/>' : ''}${body}<path d="${SHIELD}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/></svg>` };
const big = (x, y, z, f, t) => `<text x="${x}" y="${y}" font-family="Barlow Condensed,Anton,Arial Narrow,Arial,sans-serif" font-weight="800" font-size="${z}" fill="${f}" text-anchor="middle">${t}</text>`;
const playerCard = (w, o, key = '') => { const s = SKIN[o.sk], h = HAIR[o.hr], t = tier(o.nt), c = t === 3 ? '#160b45' : MET[t][2];
  return card(w, t, `${o.hr % 2 ? `<path d="M57 34q13 4 9 24-6-2-8-12z" fill="${h}"/>` : `<circle cx="50" cy="26" r="6" fill="${h}"/>`}<path d="M45 48h10v16H45z" fill="${s}"/><path d="M45 54q5 5 10 0v5q-5 4-10 0z" fill="#000" opacity=".18"/><ellipse cx="50" cy="42" rx="10" ry="12" fill="${s}"/><path d="M39.5 42q-1-16 10.5-16t10.5 16q-3-8-9-9-8 0-12 9z" fill="${h}"/>${at(kit(62, SHIRT, o.a, o.b, o.p, o.n, 'c' + key + w), 19, 54)}${big(23, 40, 25, c, o.nt)}<path d="M15 45h16" stroke="${c}" stroke-width="2"/><path d="M32 119h36" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`) };
const cupCard = (w, k) => card(w, k % 3, at(cup(58, k), 21, 36), true);
const LOCK = '<path d="M41 66v-9q0-10 9-10t9 10v9" fill="none" stroke="#8494b5" stroke-width="5"/><rect x="35" y="64" width="30" height="24" rx="4" fill="#8494b5"/>';
const NOCUP = `<svg width="54" height="72" viewBox="0 0 100 134" aria-hidden="true"><path d="${SHIELD}" fill="#ffffff0d" stroke="#5c6c90" stroke-width="3" stroke-dasharray="7 6"/>${LOCK}</svg>`;
const HEX = 'M50 3L93 27V77L50 101 7 77V27Z';
const hexBadge = (w, k) => { const [a, b, c] = MET[[2, 1, 0, 3][k % 4]]; return `<svg width="${w}" height="${Math.round(w * 1.04)}" viewBox="0 0 100 104" aria-hidden="true"><path d="${HEX}" fill="${b}"/><path d="M50 3L93 27 7 77V27Z" fill="${a}"/><path d="M50 13L84 32V72L50 91 16 72V32Z" fill="#17121f"/><path d="M50 13L84 32 16 72V32Z" fill="#30263f"/>${at(kit(56, TANK, k % 9, [7, 3, 7, 6, 3, 7, 5, 1, 6][k % 9], (k * 2) % 5, k + 4, 'h' + w), 22, 23)}<path d="${HEX}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/></svg>` };
const NOTANK = `<svg width="58" height="60" viewBox="0 0 100 104" aria-hidden="true"><path d="${HEX}" fill="#ffffff0d" stroke="#6f6480" stroke-width="3" stroke-dasharray="7 6"/><g transform="translate(0 -14)" opacity=".85">${LOCK}</g></svg>`;
const shoeCard = (w, o) => { const [a, b, c] = MET[tier(o.nt)], F = 'M18 4H124V84L108 100H4V18Z'; return `<svg width="${w}" height="${Math.round(w * 104 / 128)}" viewBox="0 0 128 104" aria-hidden="true"><path d="${F}" fill="${b}"/><path d="M23 11H117V81L105 93H11V22Z" fill="#17121f"/><path d="M70 11H117V34L52 93H11V72Z" fill="${INKS[o.a][0]}" opacity=".55"/><path d="M96 11h9L22 93h-9z" fill="#fff" opacity=".18"/>${big(29, 38, 25, a, o.nt)}<ellipse cx="66" cy="88" rx="42" ry="3" fill="#000" opacity=".4"/>${at(shoe(78, o.a, o.b, o.hi, o.d), 34, 25)}<path d="${F}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/></svg>` };
// tribunes : points de foule déterministes
const crowd = (y0, y1, c, seed) => { let d = ''; for (let i = 0; i < 260; i++) { const h = hash(seed + i); d += `M${h % 700} ${y0 + (h >>> 12) % (y1 - y0)}h.01` } return `<path d="${d}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>` };
const mast = (x, s) => `<path d="M${x - 14} 8L${x - 130 * s - 60} 150H${x + 60 - 130 * s}L${x + 14} 8z" fill="#dff1ff" opacity=".09"/><path d="M${x} 20v66" stroke="#33456b" stroke-width="4"/><path d="M${x - 20} 4h40v18h-40z" fill="#33456b"/><g fill="#fff">${[0, 1, 2, 3].map(i => `<circle cx="${x - 14 + i * 9.4}" cy="9" r="3"/><circle cx="${x - 14 + i * 9.4}" cy="17" r="3"/>`).join('')}</g>`;
const sceneSvg = b => `<svg class="scene" viewBox="0 0 700 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${b}</svg>`;
const tilt = (svg, x, y, a, px, py) => `<g transform="rotate(${a} ${px} ${py})">${at(svg, x, y)}</g>`;
const STADIUM = () => sceneSvg(`<path d="M0 52Q350 84 700 52V112H0Z" fill="#121d38"/>${crowd(70, 104, '#5f78ad', 'a')}${crowd(70, 104, '#e4ff3c', 'bb').replace('2.6', '1.5')}<path d="M0 104H700V112H0Z" fill="#0a1226"/><path d="M0 112H700V150H0Z" fill="#1f8a47"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${i * 100 + 20} 112h50l${(i - 3) * 14 + 6} 38h-62z" fill="#26a154"/>`).join('')}<path d="M0 116H700M350 112v38" stroke="#fff" stroke-width="1.5" opacity=".8"/><ellipse cx="350" cy="136" rx="120" ry="13" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/>${mast(205, 1)}${mast(495, -1)}${mast(60, 1)}${mast(640, -1)}${tilt(playerCard(70, { a: 1, b: 7, p: 1, n: 10, nt: 88, sk: 1, hr: 1 }, 'x'), 240, 50, -9, 275, 140)}${tilt(playerCard(70, { a: 0, b: 7, p: 4, n: 7, nt: 83, sk: 3, hr: 0 }, 'y'), 390, 50, 9, 425, 140)}${at(playerCard(82, { a: 2, b: 3, p: 3, n: 9, nt: 97, sk: 0, hr: 3 }, 'z'), 309, 34)}<ellipse cx="482" cy="146" rx="15" ry="3" fill="#000" opacity=".35"/>${at(ball(30), 467, 116)}`);
const ARENA = () => sceneSvg(`<path d="M0 30Q350 70 700 30V110H0Z" fill="#1d1629"/>${crowd(56, 104, '#7a6a99', 'c')}${crowd(56, 104, '#ff8a2b', 'dd').replace('2.6', '1.5')}${[150, 265, 435, 550].map((x, i) => `<path d="M${x - 8} 0L${x + (i < 2 ? 30 : -110)} 150h90L${x + 8} 0z" fill="#fff2dc" opacity=".08"/><path d="M${x - 12} 0h24l-4 7h-16z" fill="#fff"/>`).join('')}<path d="M0 104H700V112H0Z" fill="#ff7a1a"/><path d="M0 112H700V150H0Z" fill="#dba765"/>${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 50} 112l${(i - 7) * 8} 38" stroke="#bd8544" stroke-width="1.5"/>`).join('')}<path d="M300 112h100l34 38H266z" fill="#5b2bbd"/><path d="M300 112h100l34 38M300 112l-34 38" stroke="#fff" stroke-width="2" fill="none"/><path d="M345 62h10v50h-10z" fill="#3b3149"/><path d="M306 8h88v58h-88z" fill="#f3f6ff" opacity=".93"/><path d="M306 8h88v58h-88zM333 32h34v24h-34z" fill="none" stroke="#ff5a1f" stroke-width="3"/><path d="M335 68l7 26h16l7-26M341 69l14 25M359 69l-14 25M338 80h24" fill="none" stroke="#fff" stroke-width="1.6"/><ellipse cx="350" cy="67" rx="17" ry="4" fill="none" stroke="#ff5a1f" stroke-width="4"/>${at(hoopBall(34), 402, 12)}<path d="M446 60q-6-20-14-26M455 52q-4-14-12-22" stroke="#ffb066" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>${tilt(shoeCard(98, { a: 0, b: 7, hi: true, d: 0, nt: 91 }), 196, 62, -5, 245, 140)}${tilt(shoeCard(98, { a: 4, b: 3, hi: true, d: 2, nt: 96 }), 408, 62, 5, 457, 140)}`);

// ---------- ce que le jeu utilise ----------
const EAR = 'M4 48V44Q4 37 9 33L10 9Q11 1 19 5L40 17H60L81 5Q89 1 90 9L91 33Q96 37 96 44V72Q96 97 71 97H29Q4 97 4 72Z';
const avCrest = (d, f, vb, y, z) => (l, n) => { const c = INKS[hash(n) % 7][0], k = c === '#f0b429' ? '#1d2b3a' : '#fff'; return `<svg viewBox="${vb}" width="100%" height="100%" aria-hidden="true"><path d="${d}" fill="${c}"/><path d="${f}" fill="#fff" opacity=".16"/><path d="${d}" fill="none" stroke="#e9eefb" stroke-width="6" stroke-linejoin="round"/><text x="50" y="${y}" text-anchor="middle" font-size="${z}" font-weight="800" fill="${k}">${l}</text></svg>` };
const avatar = {
  foot: avCrest(SHIELD, 'M50 3L62 10 94 7V40L6 92V7L38 10Z', '0 0 100 134', 88, 62), basket: avCrest(HEX, 'M50 3L93 27 7 77V27Z', '0 0 100 104', 70, 52),
  chat: (l, n) => { const [f, t] = [['#fff', '#35313d'], ['#4b3b4d', '#fff'], ['#ffc27a', '#35313d'], ['#cfd3df', '#35313d'], ['#c9a07a', '#2b1c10']][hash(n) % 5]; return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="${EAR}" fill="${f}" stroke="#35313d" stroke-width="5"/><path d="M17 13l13 8-12 9zM83 13l-13 8 12 9z" fill="#f6c9b4"/><text x="50" y="75" text-anchor="middle" font-size="50" font-weight="900" fill="${t}">${l}</text></svg>` },
  univ: (l, n) => `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="M10 6h80v46q0 28-40 44Q10 80 10 52z" fill="${['#1b2c4f', '#8c2438', '#2f5a46', '#6b4a35'][hash(n) % 4]}" stroke="#c9a24b" stroke-width="6"/><text x="50" y="66" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="46" font-weight="700" fill="#fff">${l}</text></svg>`
};
const deco = `<div class="thDeco" aria-hidden="true">`;
const PLAY = { snd: L('Sons du jeu', 'Game sounds'), share: L('Barbotine, un jeu de lettres à deux. Viens jouer avec moi !', 'Barbotine, a word game for two. Come play with me!') };
const X = {
  foot: {
    font: 'Barlow',
    s: { ...PLAY,
      fullLog: L(' (carton plein)', ' (clean sweep)'), fullMsg: L(' · carton plein +40', ' · clean sweep +40'), think: L("L'arbitre consulte la vidéo…", 'The referee is checking the replay…'),
      centre: L("Le premier mot doit passer par le point d'engagement, au centre.", 'The first word must cover the kick-off spot in the centre.'),
      outK: L('Coup de sifflet final', 'Final whistle'), outP: L('La carte unique de cette partie, tirée des mots joués. Elle rejoint ta collection, sur l\'accueil.', "This game's one-of-a-kind card, drawn from the words played. It joins your collection on the home screen."),
      shelf: L('Mes trophées', 'My trophies'), shelfTip: L("Touche un trophée pour voir comment l'obtenir.", 'Tap a trophy to see how to earn it.'), shelfNew: L("Retrouve-les dans tes trophées, à l'accueil.", 'Find them in your trophies, on the home screen.'),
      gallery: L('Ma collection de cartes', 'My card collection'), surprise: L('Ballon surprise', 'Surprise ball'), surpriseT: L('Ballon surprise !', 'Surprise ball!'), surpriseS: L('Tu as récupéré le ballon.', 'You won the ball.'),
      fullT: L('Carton plein !', 'Clean sweep!'), fullS: L('Les 7 tuiles au fond des filets.', 'All 7 tiles in the back of the net.'), foot: L('Un jeu de lettres à deux, du coup d\'envoi au coup de sifflet.', 'A word game for two, from kick-off to final whistle.')
    },
    bon: { full: L([' carton plein', ' cartons pleins'], [' clean sweep', ' clean sweeps']), sur: L([' ballon surprise', ' ballons surprise'], [' surprise ball', ' surprise balls']) },
    stat: { "Bienvenue à l'atelier": L('Bienvenue au stade', 'Welcome to the stadium'), "Règles de l'atelier": L('Règles du match', 'Match rules'), "Sons d'atelier": PLAY.snd, 'tour de potier': L("point d'engagement", 'kick-off spot'), 'fournée complète': L('carton plein', 'clean sweep') },
    centreTxt: L("le point d'engagement", 'the kick-off spot'),
    cele: [
      { min: 20, t: [L('Belle passe !', 'Lovely pass!'), L('Joli dribble !', 'Nice dribble!'), L('Bien cadré !', 'On target!'), L('Quel contrôle !', 'What a touch!')], s: [L('Le public se lève.', 'The crowd is on its feet.'), L('La défense est prise de vitesse.', 'The defence is left behind.'), L('Une action bien construite.', 'A well-worked move.')] },
      { min: 40, t: [L('Buuuut !', 'Goooal!'), L('Pleine lucarne !', 'Top corner!'), L('Coup franc direct !', 'Straight from the free kick!')], s: [L('Le stade explose.', 'The stadium erupts.'), L("La gardienne n'a rien vu.", 'The keeper never saw it.'), L('À revoir au ralenti.', 'One for the slow-motion replay.')] },
      { min: 60, t: [L('But de légende !', 'Legendary goal!'), L('Retourné acrobatique !', 'Overhead kick!'), L('Le but de la saison !', 'Goal of the season!')], s: [L('Le tour du stade s\'impose.', 'Time for a lap of honour.'), L('On en parlera dans tous les vestiaires.', 'Every dressing room will talk about it.'), L('Le ballon en est encore tout étourdi.', 'The ball is still dizzy.')] }
    ],
    badges: { premier: L("Coup d'envoi", 'Kick-off'), long7: L('Longue passe', 'Long pass'), long9: L('Transversale', 'Cross-field ball'), p40: L('Pleine lucarne', 'Top corner'), p60: L('But de la saison', 'Goal of the season'), p80: L('Légende du stade', 'Stadium legend'), full: L('Carton plein', 'Clean sweep'), glaze: L('Récupératrice', 'Ball winner'), contest: L('Appel à la vidéo', 'Video review'), win5: L('Série en cours', 'Winning run'), win10: L('Championne', 'Champion'), games10: L('Titulaire indiscutable', 'First-team regular'), remontada: L('Remontada', 'Comeback'), chat20: L('Voix des tribunes', 'Voice of the stands') },
    glazeD: L('Couvrir une case ballon surprise.', 'Cover a surprise-ball square.'),
    badge: (k, on) => on ? cupCard(54, k) : NOCUP,
    sur: ball(40), ctr: '<svg width="70%" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="3"/><path d="M20 1v38" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="20" r="5" fill="currentColor"/></svg>',
    obj: (r, w) => { return playerCard(w, shirtOf(r)) }, objName: r => shirtOf(r).name,
    logo: ball(24), login: ball(72), hero: deco + STADIUM() + '</div>', peek: '',
    cele1: (lv, full) => full ? cupCard(110, 3) : ball(84),
    conf: { cols: ['#e4ff3c', '#35d6ff', '#7a5cff', '#ffffff', '#ff4d6d'], draw: (x, p) => x.fillRect(-p.s * .35, -p.s * .8, p.s * .7, p.s * 1.6) },
    reacts: ['⚽', '😮', '😂', '👏'], img: { bg: '#0a1122', acc: '#e4ff3c', soft: '#aab8d6', ink: '#ffffff', line: '#26355a' }
  },
  basket: {
    font: 'Rubik',
    s: { ...PLAY,
      fullLog: L(' (7 majeur)', ' (starting seven)'), fullMsg: L(' · 7 majeur +40', ' · starting seven +40'), think: L('Temps mort…', 'Time-out…'),
      centre: L("Le premier mot doit passer par le rond d'entre-deux, au centre.", 'The first word must cover the jump-ball circle in the centre.'),
      outK: L('Fin du match', 'End of the game'), outP: L('La carte unique de cette partie, tirée des mots joués. Elle rejoint ta collection, sur l\'accueil.', "This game's one-of-a-kind card, drawn from the words played. It joins your collection on the home screen."),
      shelf: L('Mon vestiaire', 'My locker room'), shelfTip: L("Touche un insigne pour voir comment l'obtenir.", 'Tap a badge to see how to earn it.'), shelfNew: L("Retrouve-les dans ton vestiaire, à l'accueil.", 'Find them in your locker room, on the home screen.'),
      gallery: L('Ma collection de baskets', 'My sneaker collection'), surprise: L('Panier surprise', 'Surprise hoop'), surpriseT: L('Panier surprise !', 'Surprise hoop!'), surpriseS: L('Tu as trouvé le panier.', 'You found the hoop.'),
      fullT: L('Le 7 majeur !', 'Starting seven!'), fullS: L("Tes 7 tuiles sur le terrain d'un seul coup.", 'All 7 tiles on court in one move.'), foot: L("Un jeu de lettres à deux, jusqu'au buzzer.", 'A word game for two, right to the buzzer.')
    },
    bon: { full: L([' « 7 majeur »', ' « 7 majeur »'], [' starting seven', ' starting sevens']), sur: L([' panier surprise', ' paniers surprise'], [' surprise hoop', ' surprise hoops']) },
    stat: { "Bienvenue à l'atelier": L('Bienvenue sur le parquet', 'Welcome to the court'), "Règles de l'atelier": L('Règles du match', 'Game rules'), "Sons d'atelier": PLAY.snd, 'tour de potier': L("rond d'entre-deux", 'jump-ball circle'), 'fournée complète': L('7 majeur', 'starting seven') },
    centreTxt: L("le rond d'entre-deux", 'the jump-ball circle'),
    cele: [
      { min: 20, t: [L('Joli panier !', 'Nice basket!'), L('Belle passe !', 'Great assist!'), L('Rien que le filet !', 'Nothing but net!'), L('Bien joué !', 'Well played!')], s: [L('Le ballon a caressé le filet.', 'The ball kissed the net.'), L('Le banc est debout.', 'The bench is on its feet.'), L('Un tir tout en douceur.', 'A silky smooth shot.')] },
      { min: 40, t: [L('Tir à trois points !', 'Three-pointer!'), L('Contre-attaque éclair !', 'Lightning fast break!'), L('Quel smash !', 'What a dunk!')], s: [L("L'arceau en tremble encore.", 'The rim is still shaking.'), L('La salle est en feu.', 'The arena is on fire.'), L('La défense demande un temps mort.', 'The defence wants a time-out.')] },
      { min: 60, t: [L('Panier au buzzer !', 'Buzzer beater!'), L('Smash de légende !', 'Legendary dunk!'), L('Meilleure joueuse du match !', 'Player of the game!')], s: [L('Le panneau ne s\'en remettra pas.', 'The backboard may never recover.'), L('À voir et à revoir au ralenti.', 'Straight to the highlight reel.'), L('Ton maillot mérite le plafond.', 'Your jersey belongs in the rafters.')] }
    ],
    badges: { premier: L('Entre-deux', 'Tip-off'), long7: L('Grande envergure', 'Long wingspan'), long9: L("Tir du milieu de terrain", 'Half-court shot'), p40: L('Trois points', 'Three-pointer'), p60: L('Smash', 'Slam dunk'), p80: L('Panier au buzzer', 'Buzzer beater'), full: L('Le 7 majeur', 'Starting seven'), glaze: L('Reine du rebond', 'Rebound queen'), contest: L('Contre propre', 'Clean block'), win5: L('Main chaude', 'Hot hand'), win10: L('Meilleure joueuse', 'Most valuable player'), games10: L('Pilier du vestiaire', 'Locker-room leader'), remontada: L('Retour au score', 'Comeback'), chat20: L('Ambianceuse du banc', 'Bench hype') },
    glazeD: L('Couvrir une case panier surprise.', 'Cover a surprise-hoop square.'),
    badge: (k, on) => on ? hexBadge(58, k) : NOTANK,
    sur: HOOP, ctr: '<svg width="70%" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="20" cy="20" r="16"/><path d="M20 4v32M4 20h32M9 9q9 11 0 22M31 9q-9 11 0 22"/></g></svg>',
    obj: (r, w) => { return shoeCard(w, shoeOf(r)) }, objName: r => shoeOf(r).name,
    logo: hoopBall(24), login: hoopBall(72), hero: deco + ARENA() + '</div>', peek: '',
    cele1: (lv, full) => full ? hexBadge(120, 3) : hoopBall(84),
    conf: { cols: ['#ff7a1a', '#8b5cff', '#ffc53d', '#ffffff', '#35d6ff'], draw: (x, p) => { x.beginPath(); x.arc(0, 0, p.s * .6, 0, 7); x.fill() } },
    reacts: ['🏀', '😮', '😂', '🔥'], img: { bg: '#120e19', acc: '#ff8a2b', soft: '#b9aecb', ink: '#ffffff', line: '#3a2f4c' }
  },
  chat: {
    font: '"M PLUS Rounded 1c"',
    s: {
      fullLog: L(' (portée complète)', ' (full litter)'), fullMsg: L(' · portée complète +40', ' · full litter +40'), think: L('Le chat réfléchit…', 'The cat is thinking…'),
      centre: L('Le premier mot doit passer par la patte, au centre.', 'The first word must cover the paw in the centre.'),
      outK: L('Il a rejoint le panier', 'Joined the basket'), outP: L("Le chaton de cette partie, né des mots joués. Il rejoint tes chatons, sur l'accueil.", "This game's kitten, born from your words. It joins your kittens on the home screen."),
      shelf: L('Ma chatterie', 'My cattery'), shelfTip: L("Touche un chat pour voir comment l'obtenir.", 'Tap a cat to see how to earn it.'), shelfNew: L("Retrouve-les dans ta chatterie, à l'accueil.", 'Find them in your cattery, on the home screen.'),
      gallery: L('Mes chatons', 'My kittens'), surprise: L('Poisson surprise', 'Surprise fish'), surpriseT: L('Poisson surprise !', 'Surprise fish!'), surpriseS: L('Tu as attrapé le poisson.', 'You caught the fish.'),
      fullT: L('Portée complète !', 'Full litter!'), fullS: L('7 tuiles, 7 chatons dans le panier.', '7 tiles, 7 kittens in the basket.'), foot: L('Un jeu de lettres à deux, à pas de velours.', 'A word game for two, on velvet paws.'),
      snd: L('Sons du jeu', 'Game sounds'), share: L('Barbotine, un jeu de lettres à deux. Viens jouer avec moi !', 'Barbotine, a word game for two. Come play with me!')
    },
    bon: { full: L([' portée complète', ' portées complètes'], [' full litter', ' full litters']), sur: L([' poisson surprise', ' poissons surprise'], [' surprise fish', ' surprise fish']) },
    stat: {
      "Bienvenue à l'atelier": L('Bienvenue à la chatterie', 'Welcome to the cattery'), "Règles de l'atelier": L('Règles de la chatterie', 'Cattery rules'), "Sons d'atelier": L('Sons du jeu', 'Game sounds'),
      'mot triple ; le': L('mot triple ; la', 'triple word; the'), 'tour de potier': L('patte de chat', 'cat paw'), 'fournée complète': L('portée complète', 'full litter')
    },
    centreTxt: L('la patte', 'the paw'),
    cele: [
      { min: 20, t: [L('Joli coup de patte !', 'Nice paw work!'), L('Miaou !', 'Meow!'), L('Bien bondi !', 'Good pounce!'), L('Ça ronronne !', "It's purring!")], s: [L('Les moustaches frétillent.', 'Whiskers are twitching.'), L('Un ronron de contentement.', 'A contented purr.'), L('Tu retombes sur tes pattes.', 'You land on your feet.')] },
      { min: 40, t: [L('Ronron maximal !', 'Maximum purr!'), L('Quel bond !', 'What a leap!'), L('Patte de velours !', 'Velvet paw!')], s: [L('Même le chat a ouvert un œil.', 'Even the cat opened one eye.'), L('Digne du meilleur coussin.', 'Worthy of the best cushion.'), L("Toute la chatterie s'arrête pour regarder.", 'The whole cattery stops to look.')] },
      { min: 60, t: [L('Chat légendaire !', 'Legendary cat!'), L('Le roi du canapé !', 'Ruler of the sofa!'), L('Miaou royal !', 'Royal meow!')], s: [L('On en miaulera longtemps.', 'They will meow about it for ages.'), L('Double ration de croquettes !', 'Double kibble for you!'), L('Neuf vies ne suffiront pas pour oublier ça.', "Nine lives won't be enough to forget this.")] }
    ],
    badges: { premier: L('Premier coup de patte', 'First paw'), long7: L('Longue moustache', 'Long whisker'), long9: L('Queue interminable', 'Endless tail'), p40: L('Ronron de fond', 'Deep purr'), p60: L('Bond de géant', 'Giant leap'), p80: L('Chat légendaire', 'Legendary cat'), full: L('Portée complète', 'Full litter'), glaze: L('Chasseuse de poisson', 'Fish hunter'), contest: L('Griffes sorties', 'Claws out'), win5: L('Patte de velours', 'Velvet paw'), win10: L('Reine de la chatterie', 'Queen of the cattery'), games10: L('Habituée du coussin', 'Cushion regular'), remontada: L('Retombée sur ses pattes', 'Lands on her feet'), chat20: L('Miaou bavard', 'Chatty meow') },
    glazeD: L('Couvrir une case poisson surprise.', 'Cover a surprise-fish square.'),
    badge: (k, on) => on ? cat(52, k % COATS.length, { eyes: ['open', 'happy', 'sleep'][(k * 2) % 3], acc: (k % 3 === 0 ? bow() : '') + (k % 4 === 2 ? bell() : ''), tail: false }) : NOCAT,
    sur: FISH, ctr: `<svg width="62%" viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor">${PAWP}</g></svg>`,
    obj: (r, w) => { const o = kitten(r); return cat(w, o.k, o.o) }, objName: r => kitten(r).name,
    logo: cat(28, 0, { head: true }), login: cat(97, 0, { acc: bow() + bell() }),
    hero: deco + cat(66, 1, { eyes: 'happy' }) + cat(60, 2, { eyes: 'sleep' }) + cat(92, 0, { acc: bow() + bell() }) + cat(64, 3) + '</div>', peek: cat(46, 0, { head: true }),
    cele1: (lv, full) => cat(full ? 128 : 100, full ? 0 : Math.floor(Math.random() * COATS.length), { eyes: 'happy', acc: bow() + bell() }) + (full ? '<div class="litter">' + [1, 2, 3, 4, 5, 6, 2].map((k, q) => cat(38, k, { eyes: ['happy', 'open', 'sleep'][q % 3], tail: false })).join('') + '</div>' : ''),
    conf: { cols: ['#8d8791', '#ffc53d', '#6fc7a3', '#8fb8f5', '#e08a3c'], draw: (x, p) => { const s = p.s / 26; for (const [a, b, c, d] of [[0, 7, 10, 8.5], [-12.5, -2, 4, 5.4], [-5, -10, 4.2, 5.8], [5, -10, 4.2, 5.8], [12.5, -2, 4, 5.4]]) { x.beginPath(); x.ellipse(a * s, b * s, c * s, d * s, 0, 0, 7); x.fill() } } },
    reacts: ['😺', '🙀', '😹', '😻'], img: { bg: '#eceaea', acc: '#4d4759', soft: '#625c69', ink: '#35313d', line: '#d3cfd2' }
  },
  univ: {
    font: '"Libre Franklin"', serif: '"Libre Baskerville"',
    s: {
      fullLog: L(' (copie parfaite)', ' (perfect paper)'), fullMsg: L(' · copie parfaite +40', ' · perfect paper +40'), think: L('Le jury délibère…', 'The jury is deliberating…'),
      centre: L('Le premier mot doit passer par le livre ouvert, au centre.', 'The first word must cover the open book in the centre.'),
      outK: L("Sorti de l'imprimerie", 'Fresh off the press'), outP: L("L'ouvrage unique de cette partie, écrit par les mots joués. Il rejoint tes ouvrages, sur l'accueil.", "This game's one-of-a-kind book, written by your words. It joins your books on the home screen."),
      shelf: L('Ma bibliothèque', 'My library'), shelfTip: L("Touche un livre pour voir comment l'obtenir.", 'Tap a book to see how to earn it.'), shelfNew: L("Retrouve-les dans ta bibliothèque, à l'accueil.", 'Find them in your library, on the home screen.'),
      gallery: L('Mes ouvrages', 'My books'), surprise: L('Étoile surprise', 'Surprise star'), surpriseT: L('Étoile surprise !', 'Surprise star!'), surpriseS: L("Tu as trouvé la case à l'étoile.", 'You found the star square.'),
      fullT: L('Félicitations du jury !', 'Summa cum laude!'), fullS: L("Copie parfaite : les 7 tuiles posées d'un coup.", 'A perfect paper: all 7 tiles in one move.'), foot: L('Un jeu de lettres à deux, pour les amoureux des mots.', 'A word game for two, for lovers of words.'),
      snd: L('Sons du jeu', 'Game sounds'), share: L('Barbotine, un jeu de lettres à deux. Viens jouer avec moi !', 'Barbotine, a word game for two. Come play with me!')
    },
    bon: { full: L([' copie parfaite', ' copies parfaites'], [' perfect paper', ' perfect papers']), sur: L([' étoile surprise', ' étoiles surprise'], [' surprise star', ' surprise stars']) },
    stat: {
      "Bienvenue à l'atelier": L('Bienvenue à la bibliothèque', 'Welcome to the library'), "Règles de l'atelier": L('Règlement de la bibliothèque', 'Library rules'), "Sons d'atelier": L('Sons du jeu', 'Game sounds'),
      'tour de potier': L('livre ouvert', 'open book'), 'fournée complète': L('copie parfaite', 'perfect paper')
    },
    centreTxt: L('le livre ouvert', 'the open book'),
    cele: [
      { min: 20, t: [L('Bien vu !', 'Well spotted!'), L('Bonne réponse !', 'Correct answer!'), L('Très bon travail !', 'Very good work!'), L('Mention assez bien !', 'Good grade!')], s: [L('Une copie soignée.', 'A neat paper.'), L("Le professeur hoche la tête.", 'The professor nods.'), L('Un argument qui se tient.', 'A solid argument.')] },
      { min: 40, t: [L('Mention bien !', 'With merit!'), L('Brillant exposé !', 'Brilliant presentation!'), L('Au tableau d’honneur !', 'On the honour roll!')], s: [L('Pas une rature.', 'Not a single crossing-out.'), L("L'amphi applaudit.", 'The lecture hall applauds.'), L('Toute la bibliothèque lève les yeux.', 'The whole library looks up.')] },
      { min: 60, t: [L('Mention très bien !', 'With distinction!'), L('Digne d’une thèse !', 'Worthy of a thesis!'), L('Major de promo !', 'Top of the class!')], s: [L('À citer en bibliographie.', 'One for the bibliography.'), L('On en parlera encore à la prochaine rentrée.', 'They will still talk about it next term.'), L('Le dictionnaire prend des notes.', 'The dictionary is taking notes.')] }
    ],
    badges: { premier: L('Première copie', 'First paper'), long7: L('Grand oral', 'Oral exam'), long9: L('Thèse fleuve', 'Epic thesis'), p40: L('Mention bien', 'With merit'), p60: L('Mention très bien', 'With distinction'), p80: L('Major de promo', 'Top of the class'), full: L('Copie parfaite', 'Perfect paper'), glaze: L('Bonne étoile', 'Lucky star'), contest: L('Droit de réponse', 'Right of reply'), win5: L("Tableau d'honneur", 'Honour roll'), win10: L('Docteure ès lettres', 'Doctor of letters'), games10: L('Habituée des lieux', 'Library regular'), remontada: L('Session de rattrapage', 'Resit passed'), chat20: L('Bavarde du fond', 'Back-row chatterbox') },
    glazeD: L('Couvrir une case étoile surprise.', 'Cover a surprise-star square.'),
    badge: (k, on) => on ? book1(k) : NOBOOK,
    sur: QM, ctr: '<svg width="66%" viewBox="0 0 40 34" aria-hidden="true"><path d="M20 7q-7-5-17-3v23q10-2 17 3 7-5 17-3V4q-10-2-17 3zM20 7v23" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
    obj: (r, w) => tomeSVG(tome(r), w), objName: r => { const b = tome(r); return KIND[b.t] + ' ' + EMB[b.e][0] },
    logo: crest(22), login: crest(64), hero: deco + shelfRow(74) + '</div>', peek: '',
    cele1: () => crest(54),
    conf: { cols: ['#c9a24b', '#8c2438', '#fbfaf5', '#7f98c4'], draw: (x, p) => x.fillRect(-p.s * .7, -p.s * .35, p.s * 1.4, p.s * .7) },
    reacts: ['👏', '😮', '😂', '❤️'], img: { bg: '#fdfcf8', acc: '#1b2c4f', soft: '#525c74', ink: '#17223c', line: '#cfcdc2' }
  }
};
const cur = X[TH] || null;
if (cur) {
  const S = cur.stat, ct = cur.centreTxt, u = TH === 'univ';
  S["Un jeu de mots croisés à deux, en français ou en anglais, tuiles en céramique. Ton pseudo et ton mot de passe te permettent de retrouver tes parties sur chaque appareil."] = L('Un jeu de mots croisés à deux, en français ou en anglais. Ton pseudo et ton mot de passe te permettent de retrouver tes parties sur chaque appareil.', 'A crossword game for two, in English or French. Your username and password let you find your games on any device.');
  S["Chacune a 7 tuiles. Fais-les glisser sur le plateau (ou touche une tuile puis une case). À ton tour, pose des lettres sur une seule ligne ou colonne, sans trou, en touchant les mots déjà posés. Le premier mot passe par le tour, au centre. Les nouvelles parties se jouent sur 15 × 15 cases."] = L(`Chacune a 7 tuiles. Fais-les glisser sur le plateau (ou touche une tuile puis une case). À ton tour, pose des lettres sur une seule ligne ou colonne, sans trou, en touchant les mots déjà posés. Le premier mot passe par ${ct}, au centre. Les nouvelles parties se jouent sur 15 × 15 cases.`, `Each player has 7 tiles. Drag them onto the board (or tap a tile, then a square). On your turn, place letters in a single row or column, without gaps, touching words already on the board. The first word covers ${ct} in the centre. New games are played on 15 × 15 squares.`);
  S['Cases émaillées :'] = L('Cases de couleur :', 'Coloured squares:');
  S["Les tuiles d'argile blanche (vides) remplacent n'importe quelle lettre et valent 0."] = L("Les tuiles blanches (vides) remplacent n'importe quelle lettre et valent 0.", 'Blank tiles stand for any letter and are worth 0.');
  S["Quelle lettre pour l'argile blanche ?"] = L('Quelle lettre pour la tuile blanche ?', 'Which letter for the blank tile?');
}
window.BT = {
  id: TH, x: cur,
  list: [
    { id: 'univ', n: L('Université', 'University'), d: L('Un livre par partie', 'A book every game') },
    { id: 'poterie', n: L('Poterie', 'Pottery'), d: L('Un vase par partie', 'A vase every game') },
    { id: 'chat', n: L('Chat kawaii', 'Kawaii cat'), d: L('Un chaton par partie', 'A kitten every game') },
    { id: 'foot', n: L('Foot', 'Football'), d: L('Une carte par partie', 'A card every game') },
    { id: 'basket', n: L('Basket', 'Basketball'), d: L('Une carte par partie', 'A card every game') }
  ],
  art: { foot: w => playerCard(w - 6, { a: 2, b: 3, p: 3, n: 9, nt: 97, sk: 0, hr: 3 }, 'p'), basket: w => shoeCard(w + 14, { a: 4, b: 3, hi: true, d: 2, nt: 96 }), chat: w => cat(w, 0, { acc: bow() + bell() }), univ: w => tomeSVG({ t: 0, e: 0, c: 1, w: 84, h: 118, f: 1, rb: true }, w) },
  txt: (k, pot) => cur && cur.s[k] !== undefined ? cur.s[k] : pot,
  av: (l, n) => cur ? avatar[TH](l, n) : '',
  seal: SEAL
};
})();
