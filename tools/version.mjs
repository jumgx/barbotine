// Écrit dans sw.js la liste des fichiers du jeu et un numéro de version tiré de leur contenu.
// Sans nouveau numéro, les téléphones gardent l'ancienne version. --check : vérifie sans rien écrire.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), at = f => new URL(f, root);
const files = ['index.html', 'manifest.webmanifest', ...readdirSync(at('css')).map(f => 'css/' + f), ...readdirSync(at('js')).map(f => 'js/' + f),
  ...readdirSync(at('icons')).filter(f => !f.startsWith('shot-')).map(f => 'icons/' + f)].sort();
const hash = createHash('sha256'); for (const f of files) hash.update(f).update(readFileSync(at(f)));
const old = readFileSync(at('sw.js'), 'utf8');
const sw = old.replace(/const VERSION = '.*';/, `const VERSION = '${hash.digest('hex').slice(0, 10)}';`).replace(/const PRECACHE = \[.*\];/, `const PRECACHE = [${files.map(f => `'${f}'`).join(', ')}];`);
if (process.argv.includes('--check')) { if (sw !== old) { console.error('sw.js n\'est pas à jour : lance « npm run build ».'); process.exit(1) } console.log('sw.js est à jour.') }
else { writeFileSync(at('sw.js'), sw); console.log(files.length + ' fichiers, ' + sw.match(/VERSION = '(.*)'/)[1]) }
