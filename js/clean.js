// Contrôle de tout ce qui vient de la base avant affichage ou calcul.
// Une partie est écrite par deux appareils : un nombre doit rester un nombre et un mot des lettres,
// pour qu'aucun code glissé dans une donnée ne puisse s'exécuter dans la page.
const cNum = v => Number.isFinite(+v) ? +v : 0;
const cNumOrNull = v => v == null ? null : cNum(v);
const cTxt = n => v => String(v == null ? '' : v).slice(0, n);
const cBit = v => v === 1 ? 1 : 0;
const cWord = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 15);
const cList = f => v => Array.isArray(v) ? v.map(f) : [];
const cPair = f => v => [0, 1].map(k => f(Array.isArray(v) ? v[k] : undefined));
const cOpt = f => v => v ? f(v) : v == null ? v : undefined;
const cFlag = v => !!v;
const cTiles = n => v => String(v == null ? '' : v).replace(/[^A-Z?]/g, '').slice(0, n);
// Ne touche qu'aux champs présents et laisse les autres tels quels : la partie est ensuite réécrite dans la base.
const cObj = shape => v => { const o = { ...(v && typeof v === 'object' ? v : {}) }; for (const k in shape) if (k in o) o[k] = shape[k](o[k]); return o };

const cTile = cObj({ i: cNum, ch: v => cWord(v).slice(0, 1), j: cFlag });
const cBest = cOpt(cObj({ w: cWord, p: cNum, t: cList(cTile) }));
const cMove = cObj({ by: cBit, k: cTxt(12), t: cNum, w: cList(cWord), p: cNum, n: cNum, full: cFlag, bm: cBest, bon: cList(cTxt(12)), ok: cOpt(cList(cWord)) });
const cleanGame = cObj({
  lang: cTxt(2), p: cPair(cTxt(40)), pk: cPair(cTxt(40)), board: v => String(v).replace(/[^A-Za-z.]/g, '.'),
  racks: cPair(cTiles(7)), bag: cTiles(120), scores: cPair(cNum), turn: cBit, status: cTxt(10), zero: cNum,
  pending: cOpt(cObj({ by: cBit, tiles: cList(cTile), left: cTiles(7), bad: cList(cWord), pts: cNum })),
  extra: cList(cWord), log: cList(cMove), last: cList(cNum), glaze: cNumOrNull, created: cNum, updated: cNum,
  why: cTxt(200), winner: cNum, nudge: cOpt(cObj({ at: cNum, n: cNum }))
});
const cleanHist = cObj({ pk: cPair(cTxt(40)), p: cPair(cTxt(40)), scores: cPair(cNum), winner: cNum, ended: cNum, size: cNum, best: cPair(cBest), seed: cTxt(20000), remontada: cPair(cFlag) });
const cleanMsg = cObj({ g: cTxt(60), pk: cPair(cTxt(40)), by: cTxt(40), n: cTxt(40), t: cNum, txt: cTxt(500), react: cNum });
const cleanDefi = cObj({ day: cTxt(20), k: cTxt(40), n: cTxt(40), w: cWord, p: cNum, t: cNum });
