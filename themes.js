// Thèmes de Barbotine : poterie (d'origine), chat, université. Chaque joueuse choisit le sien ; le jeu est identique.
// Chargé dans <head> : pose data-theme avant l'affichage. Sans ce fichier, le jeu reste en poterie.
(() => {
const get = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
const EN = get('barbotine.lang') === 'en', L = (fr, en) => EN ? en : fr;
const saved = get('barbotine.theme'), TH = saved === 'chat' || saved === 'univ' ? saved : 'poterie';
document.documentElement.dataset.theme = TH;
const META = { chat: ['#eceaea', 'M+PLUS+Rounded+1c:wght@500;700;800;900'], univ: ['#1b2c4f', 'Libre+Baskerville:wght@400;700&family=Libre+Franklin:wght@400;500;600;700;800'] }[TH];
if (META) {
  document.querySelector('meta[name=theme-color]').content = META[0];
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + META[1] + '&display=swap'; document.head.appendChild(l);
}
let uid = 0;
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
  const { fur, edge = '#453e4c', pat = '', patc, belly = '#fff' } = COATS[k], dark = fur === '#4b3b4d', ln = dark ? '#ffe08a' : edge, id = 'k' + (++uid);
  const P = { calico: `<path d="M18 8h30l-2 26q-16 10-30 2z" fill="${patc}"/><path d="M78 6h28v34q-20 4-26-12z" fill="#6b5668"/>`, tux: '<path d="M60 30q-16 24-26 50h52q-10-26-26-50z" fill="#fff"/>',
    tabby: `<path d="M54 14v14M60 12v18M66 14v14M20 46h11M20 54h10M100 46h-11M100 54h-10" stroke="${patc}" stroke-width="4.5" stroke-linecap="round"/>`,
    siam: `<path d="M20 0h26v22l-26 18zM74 0h26v40L74 22z" fill="${patc}"/><ellipse cx="60" cy="56" rx="22" ry="17" fill="${patc}" opacity=".55"/>` }[pat] || '';
  const arc = d => `<path d="${d}" fill="none" stroke="${ln}" stroke-width="3" stroke-linecap="round"/>`;
  const E = eyes === 'happy' ? arc('M36 51q6-8 12 0M72 51q6-8 12 0') : eyes === 'sleep' ? arc('M36 49q6 6 12 0M72 49q6 6 12 0')
    : `<g fill="${ln}"><circle cx="42" cy="50" r="4.6"/><circle cx="78" cy="50" r="4.6"/></g><g fill="${dark ? '#2f2231' : '#fff'}"><circle cx="43.6" cy="48.3" r="1.6"/><circle cx="79.6" cy="48.3" r="1.6"/></g>`;
  const T = 'M90 104q22 2 20-16-1-12-10-10', tc = pat === 'siam' ? patc : fur;
  const body = head ? '' : (tail ? `<g fill="none" stroke-linecap="round"><path d="${T}" stroke="${edge}" stroke-width="13"/><path d="${T}" stroke="${tc}" stroke-width="8.4"/></g>` : '') +
    `<path d="M27 113C20 84 38 66 60 66s40 18 33 47q-1 3-5 3H32q-4 0-5-3z" fill="${fur}" stroke="${edge}" stroke-width="2.6"/><ellipse cx="60" cy="102" rx="17" ry="13" fill="${belly}"/><path d="M42 116v-7q6-6 12 0v7M66 116v-7q6-6 12 0v7" fill="${fur}" stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"/>`;
  return `<svg width="${w}" height="${Math.round(w * (head ? 82 / 92 : 120 / 112))}" viewBox="${head ? '14 0 92 82' : '8 0 112 120'}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${HEAD}"/></clipPath></defs>${body}<g clip-path="url(#${id})"><path d="M0 0h120v90H0z" fill="${fur}"/>${P}</g><path d="M28 13l11 8-11 9zM92 13l-11 8 11 9z" fill="#f6c9b4"/><path d="${HEAD}" fill="none" stroke="${edge}" stroke-width="2.8" stroke-linejoin="round"/>${E}<g fill="#f7b79c" opacity=".8"><ellipse cx="33" cy="60" rx="6" ry="3.8"/><ellipse cx="87" cy="60" rx="6" ry="3.8"/></g><path d="M57.6 55.5h4.800l-2.4 2.6z" fill="#b9674a"/><path d="M53 59q3.500 4.5 7 0 3.5 4.5 7 0" fill="none" stroke="${edge}" stroke-width="2.2" stroke-linecap="round"/>${acc}</svg>`;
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
const STAR = 'M20 3l4.600 11.7L37 15.5l-9.7 7.8 3.3 12.2L20 28.6 9.4 35.5l3.300-12.2L3 15.5l12.400-.8z';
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
  [L('du soleil', 'of the sun'), g => `<circle cx="20" cy="20" r="8" fill="${g}"/><path d="M20 2v6M20 32v6M2 20h6M32 20h6M7 7l4.500 4.5M28.500 28.5L33 33M33 7l-4.5 4.5M11.500 28.5L7 33" stroke="${g}" stroke-width="2.8" stroke-linecap="round"/>`],
  [L('des clés', 'of keys'), g => `<g fill="none" stroke="${g}" stroke-width="3.5" stroke-linecap="round"><circle cx="20" cy="10" r="6.5"/><path d="M20 17v20M20 30h7M20 36h5"/></g>`],
  [L('des vagues', 'of waves'), g => `<path d="M3 13q8.500-9 17 0t17 0M3 22q8.500-9 17 0t17 0M3 31q8.500-9 17 0t17 0" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round"/>`]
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

// ---------- ce que le jeu utilise ----------
const EAR = 'M4 48V44Q4 37 9 33L10 9Q11 1 19 5L40 17H60L81 5Q89 1 90 9L91 33Q96 37 96 44V72Q96 97 71 97H29Q4 97 4 72Z';
const avatar = {
  chat: (l, n) => { const [f, t] = [['#fff', '#35313d'], ['#4b3b4d', '#fff'], ['#ffc27a', '#35313d'], ['#cfd3df', '#35313d'], ['#c9a07a', '#2b1c10']][hash(n) % 5]; return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="${EAR}" fill="${f}" stroke="#35313d" stroke-width="5"/><path d="M17 13l13 8-12 9zM83 13l-13 8 12 9z" fill="#f6c9b4"/><text x="50" y="75" text-anchor="middle" font-size="50" font-weight="900" fill="${t}">${l}</text></svg>` },
  univ: (l, n) => `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><path d="M10 6h80v46q0 28-40 44Q10 80 10 52z" fill="${['#1b2c4f', '#8c2438', '#2f5a46', '#6b4a35'][hash(n) % 4]}" stroke="#c9a24b" stroke-width="6"/><text x="50" y="66" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="46" font-weight="700" fill="#fff">${l}</text></svg>`
};
const deco = `<div class="thDeco" aria-hidden="true">`;
const X = {
  chat: {
    font: '"M PLUS Rounded 1c"',
    s: {
      fullLog: L(' (portée complète)', ' (full litter)'), fullMsg: L(' · portée complète +40', ' · full litter +40'), think: L('Le chat réfléchit…', 'The cat is thinking…'),
      centre: L('Le premier mot doit passer par la patte, au centre.', 'The first word must cover the paw in the centre.'),
      outK: L('Il a rejoint le panier', 'Joined the basket'), outP: L("Le chaton de cette partie, né de vos mots. Il rejoint tes chatons, sur l'accueil.", "This game's kitten, born from your words. It joins your kittens on the home screen."),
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
    logo: cat(28, 0, { head: true }), login: cat(96, 0, { acc: bow() + bell() }),
    hero: deco + cat(66, 1, { eyes: 'happy' }) + cat(60, 2, { eyes: 'sleep' }) + cat(92, 0, { acc: bow() + bell() }) + cat(64, 3) + '</div>', peek: cat(46, 0, { head: true }),
    cele1: (lv, full) => cat(full ? 128 : 96, full ? 0 : Math.floor(Math.random() * COATS.length), { eyes: 'happy', acc: bow() + bell() }) + (full ? '<div class="litter">' + [1, 2, 3, 4, 5, 6, 2].map((k, q) => cat(38, k, { eyes: ['happy', 'open', 'sleep'][q % 3], tail: false })).join('') + '</div>' : ''),
    conf: { cols: ['#8d8791', '#ffc53d', '#6fc7a3', '#8fb8f5', '#e08a3c'], draw: (x, p) => { const s = p.s / 26; for (const [a, b, c, d] of [[0, 7, 10, 8.5], [-12.5, -2, 4, 5.4], [-5, -10, 4.2, 5.8], [5, -10, 4.2, 5.8], [12.5, -2, 4, 5.4]]) { x.beginPath(); x.ellipse(a * s, b * s, c * s, d * s, 0, 0, 7); x.fill() } } },
    reacts: ['😺', '🙀', '😹', '😻'], img: { bg: '#eceaea', acc: '#4d4759', soft: '#625c69', ink: '#35313d', line: '#d3cfd2' }
  },
  univ: {
    font: '"Libre Franklin"', serif: '"Libre Baskerville"',
    s: {
      fullLog: L(' (copie parfaite)', ' (perfect paper)'), fullMsg: L(' · copie parfaite +40', ' · perfect paper +40'), think: L('Le jury délibère…', 'The jury is deliberating…'),
      centre: L('Le premier mot doit passer par le livre ouvert, au centre.', 'The first word must cover the open book in the centre.'),
      outK: L("Sorti de l'imprimerie", 'Fresh off the press'), outP: L("L'ouvrage unique de cette partie, écrit par vos mots. Il rejoint tes ouvrages, sur l'accueil.", "This game's one-of-a-kind book, written by your words. It joins your books on the home screen."),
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
  S["Un jeu de mots croisés à deux, en français ou en anglais, tuiles en céramique. Ton pseudo et ton code à 4 chiffres te permettent de retrouver tes parties sur chaque appareil."] = L('Un jeu de mots croisés à deux, en français ou en anglais. Ton pseudo et ton code à 4 chiffres te permettent de retrouver tes parties sur chaque appareil.', 'A crossword game for two, in English or French. Your username and 4-digit code let you find your games on any device.');
  S["Chacune a 7 tuiles. Fais-les glisser sur le plateau (ou touche une tuile puis une case). À ton tour, pose des lettres sur une seule ligne ou colonne, sans trou, en touchant les mots déjà posés. Le premier mot passe par le tour, au centre. Les nouvelles parties se jouent sur 15 × 15 cases."] = L(`Chacune a 7 tuiles. Fais-les glisser sur le plateau (ou touche une tuile puis une case). À ton tour, pose des lettres sur une seule ligne ou colonne, sans trou, en touchant les mots déjà posés. Le premier mot passe par ${ct}, au centre. Les nouvelles parties se jouent sur 15 × 15 cases.`, `Each player has 7 tiles. Drag them onto the board (or tap a tile, then a square). On your turn, place letters in a single row or column, without gaps, touching words already on the board. The first word covers ${ct} in the centre. New games are played on 15 × 15 squares.`);
  S['Cases émaillées :'] = L('Cases de couleur :', 'Coloured squares:');
  S["Les tuiles d'argile blanche (vides) remplacent n'importe quelle lettre et valent 0."] = L("Les tuiles blanches (vides) remplacent n'importe quelle lettre et valent 0.", 'Blank tiles stand for any letter and are worth 0.');
  S["Quelle lettre pour l'argile blanche ?"] = L('Quelle lettre pour la tuile blanche ?', 'Which letter for the blank tile?');
}
window.BT = {
  id: TH, x: cur,
  list: [
    { id: 'poterie', n: L('Poterie', 'Pottery'), d: L("Le thème d'origine, à l'atelier. Un vase par partie.", 'The original theme, in the studio. A vase for every game.') },
    { id: 'chat', n: L('Chat kawaii', 'Kawaii cat'), d: L('Gris perle, un chaton à collectionner par partie.', 'Pearl grey, a kitten to collect in every game.') },
    { id: 'univ', n: L('Université', 'University'), d: L('Tuiles ivoire, un livre à collectionner par partie.', 'Ivory tiles, a book to collect in every game.') }
  ],
  art: { chat: () => cat(58, 0, { acc: bow() + bell() }), univ: () => tomeSVG({ t: 0, e: 0, c: 1, w: 84, h: 118, f: 1, rb: true }, 54) },
  txt: (k, pot) => cur && cur.s[k] !== undefined ? cur.s[k] : pot,
  av: (l, n) => cur ? avatar[TH](l, n) : '',
  seal: SEAL
};
})();
