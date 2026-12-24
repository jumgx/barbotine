// Dictionnaires : français (mots.txt) et anglais (mots-en.txt), chargés à la demande.
// Un mot = une majuscule (nombre de lettres communes avec le mot précédent, A = 0) puis la fin du mot.
const DICTS = {}, dictLoading = {};
let dict = null; // liste triée des mots de la langue en cours, null tant qu'elle charge
function loadDict(l){
  if (DICTS[l] || dictLoading[l]) return;
  dictLoading[l] = fetch(l === 'en' ? 'mots-en.txt' : 'mots.txt').then(r => { if (!r.ok) throw new Error(r.status); return r.text() }).then(s => {
    const arr = []; let prev = '', i = 0;
    while (i < s.length) {
      const n = s.charCodeAt(i) - 65; let j = i + 1;
      while (j < s.length && s.charCodeAt(j) > 96) j++;
      const w = prev.slice(0, n) + s.slice(i + 1, j); arr.push(w); prev = w; i = j;
    }
    DICTS[l] = arr; if (gLang === l) dict = arr; render();
  }).catch(() => { dictLoading[l] = null; say(L('Le dictionnaire ne se charge pas. Recharge la page.', "The dictionary won't load. Reload the page."), true) });
}
// Langue de la partie affichée (ou de l'interface sur l'accueil) : valeurs des lettres + dictionnaire.
function useLang(l){
  if (l !== 'en') l = 'fr';
  gLang = l; VAL = l === 'en' ? VAL_EN : VAL_FR;
  dict = DICTS[l] || null;
  if (!dict) loadDict(l);
}
// Recherche dichotomique : position du premier mot >= p.
function wordPos(p){
  let lo = 0, hi = dict.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (dict[m] < p) lo = m + 1; else hi = m }
  return lo;
}
const inDict = w => dict[wordPos(w)] === w;
const hasPrefix = p => { const w = dict[wordPos(p)]; return w !== undefined && w.startsWith(p) };
const isWord = (g, w) => (dict && inDict(w.toLowerCase())) || (g.extra || []).includes(w);
