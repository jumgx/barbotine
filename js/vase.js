// Vase unique dessiné à partir des mots de la partie (thème poterie).
const GLAZES = [['#86b9ad',L('céladon', "celadon")],['#5fa3ab',L('turquoise', "turquoise")],['#d9a441',L('miel', "honey")],['#b35437',L('terre cuite', "terracotta")],['#4a3b35',L('grès noir', "black stoneware")],['#efe6d8',L('porcelaine', "porcelain")],['#7d93b8',L('bleu cobalt', "cobalt blue")],['#a86f8c',L('prune', "plum")]];
const FORMS = [L('Amphore', "Amphora"),L('Jarre', "Jar"),L('Bol', "Bowl"),L('Gourde', "Flask"),L('Vase boule', "Globe vase"),L('Carafe', "Carafe"),L('Pichet', "Pitcher"),L('Urne', "Urn")];
// Objet unique de la partie : vase, chaton ou livre selon le thème.
const vaseSVG = (seed, w = 110) => TH ? TH.obj(rng(seed), w) : potSVG(seed, w);
function potSVG(seed, w){
  const r = rng(seed), H = 140, cx = 60;
  const foot = 14 + r() * 12, belly = 28 + r() * 18, bellyY = 70 + r() * 35, neck = 9 + r() * 12, neckY = 30 + r() * 18, lip = neck + 3 + r() * 9, top = 12;
  const p = s => [cx + s, cx - s];
  const path = `M${cx - foot},${H} L${cx + foot},${H} C${cx + belly},${H - 8} ${cx + belly * 1.05},${bellyY + 12} ${cx + belly},${bellyY} C${cx + belly * .95},${bellyY - 22} ${cx + neck},${neckY + 14} ${cx + neck},${neckY} C${cx + neck},${neckY - 8} ${cx + lip},${top + 6} ${cx + lip},${top} L${cx - lip},${top} C${cx - lip},${top + 6} ${cx - neck},${neckY - 8} ${cx - neck},${neckY} C${cx - neck},${neckY + 14} ${cx - belly * .95},${bellyY - 22} ${cx - belly},${bellyY} C${cx - belly * 1.05},${bellyY + 12} ${cx - belly},${H - 8} ${cx - foot},${H} Z`;
  const gi = Math.floor(r() * GLAZES.length); let gj = Math.floor(r() * GLAZES.length); if (gj === gi) gj = (gj + 3) % GLAZES.length;
  const body = GLAZES[gi][0], glaze = GLAZES[gj][0], id = 'v' + Math.floor(r() * 1e9) + 'w' + w; // largeur dans l'id : un même vase caché ailleurs dans la page ne doit pas voler le découpage
  const dripY = neckY + 10 + r() * 25; let drip = `M0,0 L120,0 L120,${dripY}`;
  for (let x = 120; x > 0; x -= 10 + r() * 8) { const d = r() < .5 ? 8 + r() * 22 : 0; drip += ` Q${x - 4},${dripY + d} ${x - 8},${dripY}` }
  drip += ' L0,' + dripY + ' Z';
  const bands = Math.floor(r() * 3); let bh = '';
  for (let b = 0; b < bands; b++) { const y = bellyY - 10 + b * 9 + r() * 6; bh += `<rect x="0" y="${y.toFixed(1)}" width="120" height="${(1.5 + r() * 2).toFixed(1)}" fill="${GLAZES[(gi + 2 + b) % GLAZES.length][0]}" opacity=".8"/>` }
  let dots = ''; for (let s = 0; s < 26; s++) dots += `<circle cx="${(cx - belly + r() * belly * 2).toFixed(1)}" cy="${(neckY + r() * (H - neckY)).toFixed(1)}" r="${(.5 + r() * .9).toFixed(1)}" fill="#3b2118" opacity=".18"/>`;
  return `<svg width="${w}" height="${Math.round(w * 150 / 120)}" viewBox="0 0 120 150" aria-hidden="true"><defs><clipPath id="${id}"><path d="${path}"/></clipPath><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>` +
    `<ellipse cx="60" cy="${H + 3}" rx="${foot + 14}" ry="4" fill="#3b2118" opacity=".12"/><g clip-path="url(#${id})"><rect width="120" height="150" fill="${body}"/>${bh}<path d="${drip}" fill="${glaze}"/>${dots}<rect width="120" height="150" fill="url(#${id}s)"/></g><ellipse cx="60" cy="${top}" rx="${lip}" ry="3" fill="#3b2118" opacity=".25"/></svg>`;
}
function vaseName(seed){ if (TH) return TH.objName(rng(seed)); const r = rng(seed); const f = FORMS[Math.floor(r() * 100) % FORMS.length]; r(); r(); r(); r(); r(); r(); const gi = Math.floor(r() * GLAZES.length); return L(f + ' ' + GLAZES[gi][1], GLAZES[gi][1].charAt(0).toUpperCase() + GLAZES[gi][1].slice(1) + ' ' + f.toLowerCase()) }
