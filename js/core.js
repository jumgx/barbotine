// Constantes du jeu, état partagé et petites fonctions communes.
let N = 15, CTR = 112, BONUS = []; // plateau affiché : taille, case centrale, cases bonus (voir setSize)
const VAL_FR = {A:1,E:1,I:1,N:1,O:1,R:1,S:1,T:1,U:1,L:2,D:2,M:2,C:3,P:3,G:3,B:3,V:4,F:4,H:4,J:8,Q:8,X:9,Y:9,Z:9,K:10,W:10,'?':0};
const DIST13 = {E:13,A:7,I:6,S:6,N:5,R:5,T:5,U:5,O:5,L:4,D:3,C:3,M:3,P:2,G:2,B:2,V:2,F:2,H:2,J:1,Q:1,X:1,Y:1,Z:1,K:1,W:1,'?':2};
// Anglais : répartition et valeurs maison, calculées d'après la fréquence des lettres du dictionnaire anglais.
const VAL_EN = {E:1,S:1,I:1,A:1,R:1,N:1,T:1,O:1,L:2,C:2,D:2,U:3,G:3,P:3,M:3,H:4,B:4,Y:4,F:5,V:5,K:5,W:5,Z:7,X:8,Q:10,J:10,'?':0};
const DIST_EN = {E:12,A:8,I:7,O:7,N:6,R:6,T:6,S:6,L:5,D:4,C:4,U:4,G:3,P:3,M:3,H:3,B:2,Y:2,F:2,V:1,K:1,W:1,Z:1,X:1,Q:1,J:1,'?':2};
let VAL = VAL_FR, gLang = 'fr';
const BLAB = LANG === 'en' ? {L2:'DL',L3:'TL',M2:'DW',M3:'TW'} : {L2:'LD',L3:'LT',M2:'MD',M3:'MT'};
const BNAME = TH ? {L2:L('Lettre double', 'Double letter'),L3:L('Lettre triple', 'Triple letter'),M2:L('Mot double', 'Double word'),M3:L('Mot triple', 'Triple word')} : {L2:L('Céladon, lettre double', "Celadon, double letter"),L3:L('Turquoise, lettre triple', "Turquoise, triple letter"),M2:L('Miel, mot double', "Honey, double word"),M3:L('Grès noir, mot triple', "Black stoneware, triple word")};
const DIST15 = {E:15,A:8,I:7,S:7,N:6,R:6,T:6,U:6,O:6,L:5,D:3,C:3,M:3,P:2,G:2,B:2,V:2,F:2,H:2,J:1,Q:1,X:1,Y:1,Z:1,K:1,W:1,'?':2};
const SIZE = 15; // taille des nouvelles parties
// Dispositions originales des bonus : un quart du plateau, reflété sur les diagonales et les axes.
const LAY = {
  13: {M3:[[0,3]],M2:[[1,5],[3,3]],L3:[[1,1],[4,6]],L2:[[0,6],[2,4],[5,2]]},
  15: {M3:[[0,5]],M2:[[2,4],[4,7]],L3:[[1,2],[5,6]],L2:[[1,7],[3,1],[4,5],[6,3]]}
};
const LAYS = {};
for (const n of [13, 15]) {
  const B = new Array(n * n).fill(''), Q = LAY[n];
  for (const k in Q) for (const [r, c] of Q[k]) for (const [a, b] of [[r,c],[c,r]]) for (const [x, y] of [[a,b],[n-1-a,b],[a,n-1-b],[n-1-a,n-1-b]]) B[x*n+y] = k;
  B[(n * n - 1) / 2] = 'M2'; LAYS[n] = B;
}
function setSize(g){ useLang(g.lang || 'fr'); const n = Math.round(Math.sqrt(g.board.length)) === 15 ? 15 : 13; N = n; CTR = (n * n - 1) / 2; BONUS = LAYS[n] }

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = s => s.trim().toLowerCase();
// Identifiant de document Firestore d'un pseudo (les règles refont ce calcul : garder les deux identiques).
const docId = k => encodeURIComponent(k).replace(/%/g, '_');
const store = { get(k){ try { return localStorage.getItem(k) } catch(e){ return null } }, set(k,v){ try { localStorage.setItem(k,v) } catch(e){} } };

let db = null, me = store.get('barbotine.pseudo') || '', meK = key(me);
let games = new Map(), unsub = null, curId = null, rk = [], placed = [], sel = null, xmode = false, xsel = new Set(), busy = false;
let celeNext = null;
const OPEN_K = 'invitation-par-lien-en-attente', INV_K = 'barbotine.invite';
let byInvite = false;
// Partie contre un bot : status 'solo' (et non 'active', donc ni relance ni forfait, y compris côté Worker),
// pk[1] = BOT_K + niveau (plus long que 20 caractères, donc jamais un vrai pseudo).
const BOT_K = 'bot-adversaire-automatique-', BOTN = { 1: L('Bot facile', 'Easy bot'), 2: L('Bot moyen', 'Medium bot'), 3: L('Bot difficile', 'Hard bot') };
const botLv = k => String(k).startsWith(BOT_K) ? +String(k).slice(BOT_K.length) : 0;
const live = g => g.status === 'active' || g.status === 'solo';
const botNamed = g => { const l = botLv(g.pk[1]); if (l) g.p = [g.p[0], BOTN[l]]; return g }; // nom du bot dans la langue de l'interface
let dbErr = '', lastTurnSeen = new Map(), loaded = false;
let hist = new Map(), histLoaded = false, msgs = [], unsubH = null, unsubM = null, cleaned = false, flashUntil = 0, flashT = 0;
// Identifiant tiré au hasard (impossible à deviner), précédé de la date.
const newId = () => Date.now().toString(36) + [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join('');
const DAY = 864e5, MONTH = 30 * DAY;
const wikt = w => 'https://fr.wiktionary.org/w/index.php?search=' + encodeURIComponent(w.toLowerCase()) + '&go=Lire';
const wlink = w => '<a href="' + wikt(w) + '" target="_blank" rel="noopener">' + esc(w) + '</a>';
function evText(e, g, i, link){
  const W = ws => (ws || []).map(link ? wlink : esc).join(', ');
  return { play: W(e.w) + (e.full ? TX('fullLog', L(' (fournée complète)', " (full kiln)")) : '') + (e.ok ? L(' · contesté, accepté', " · challenged, accepted") : ''), pass: L('passe', "passes"), swap: L('échange ', "swaps ") + e.n + L(' tuile', " tile") + (e.n > 1 ? 's' : ''), refused: L('mot contesté refusé : ', "challenged word refused: ") + W(e.w), quit: L('abandonne', "resigns"), forfeit: L('forfait (72 h sans jouer)', "forfeit (72 h without playing)") }[e.k] || '';
}
const readK = id => 'barbotine.read.' + id;
const unread = id => { const r = +(store.get(readK(id)) || 0); return msgs.filter(m => m.g === id && m.by !== meK && m.t > r).length };
function markRead(id){ const l = msgs.filter(m => m.g === id).reduce((t, m) => Math.max(t, m.t), 0); if (l > +(store.get(readK(id)) || 0)) { store.set(readK(id), String(l)); render() } }
const idx = g => g.pk.indexOf(meK);
const avc = n => ['#6fa597','#c88a2a','#2d7f86','#b35437','#7f3a25'][[...String(n || '')].reduce((t, c) => t + c.charCodeAt(0), 0) % 5];
const avH = n => { const l = esc((n || '?').charAt(0).toUpperCase()); return TH ? '<span class="av th">' + TM.av(l, n) + '</span>' : '<span class="av" style="background:' + avc(n) + '">' + l + '</span>' };
function ago(t){ const m = Math.round((Date.now() - t) / 60000); if (m < 1) return L("à l'instant", 'just now'); const v = m < 60 ? m + ' min' : Math.round(m / 60) < 24 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + L(' j', ' d'); return L('il y a ' + v, v + ' ago') }
function state(g){
  const i = idx(g);
  if (g.status === 'over') return 'over';
  if (g.status === 'open' || g.status === 'void') return 'open'; // invitation en attente, ou en cours d'annulation
  if (g.pending) return g.pending.by === i ? 'waitjudge' : 'judge';
  return g.turn === i ? 'mine' : 'wait';
}
let bt = 0;
function banner(t, ms){ const b = $('banner'); b.textContent = t; b.hidden = false; clearTimeout(bt); bt = setTimeout(() => b.hidden = true, ms || 3500) }
function say(t, err){ const m = $('msg'); m.textContent = t || ''; m.className = err ? 'err' : '' }
