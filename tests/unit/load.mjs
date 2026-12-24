// Charge des fichiers du jeu dans un contexte isolé, sans navigateur.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
export const read = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
export function load(names, expose, lang = 'fr'){
  const none = { getItem: k => k === 'barbotine.lang' ? lang : null, setItem() {} };
  const ctx = vm.createContext({ console, performance, structuredClone, setTimeout, TextEncoder, crypto: webcrypto, localStorage: none, window: {}, render() {}, say() {},
    document: { documentElement: {}, getElementById: () => null, createTreeWalker: () => ({ nextNode: () => null }), querySelectorAll: () => [] }, NodeFilter: {}, 
    fetch: async f => ({ ok: true, text: async () => read(f) }) });
  vm.runInContext(names.map(n => read('js/' + n + '.js')).join('\n') + '\n;globalThis.T = {' + expose + '};', ctx);
  return ctx.T;
}
