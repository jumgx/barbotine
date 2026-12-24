// Compile js/fb.js depuis fb-src.js. Avec --test : version reliée aux émulateurs, écrite dans tests/.tmp/fb.js.
import { build } from 'esbuild';
const test = process.argv.includes('--test');
await build({
  entryPoints: ['fb-src.js'], outfile: test ? 'tests/.tmp/fb.js' : 'js/fb.js', bundle: true, minify: true, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'eof',
  define: { TEST_LOCAL: String(test) }, alias: { re2js: './tools/re2js-stub.js' }, logLevel: 'info'
});
