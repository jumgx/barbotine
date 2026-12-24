import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
test('sw.js porte la version des fichiers actuels (sinon : npm run build)', () => { execFileSync(process.execPath, [fileURLToPath(new URL('../../tools/version.mjs', import.meta.url)), '--check'], { stdio: 'pipe' }) });
