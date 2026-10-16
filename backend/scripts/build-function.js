/**
 * scripts/build-function.js  ->  npm run build:function
 * Assemble la fonction Netlify en UN SEUL fichier autonome (toutes les
 * bibliotheques incluses : hono, postgres, jose) :
 *   backend/src/netlify-entry.mjs  ->  netlify/functions/api.mjs
 * A relancer apres toute modification de backend/src, avant de publier.
 */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', '..', 'netlify', 'functions', 'api.mjs');
fs.mkdirSync(path.dirname(out), { recursive: true });
buildSync({
  entryPoints: [path.join(here, '..', 'src', 'netlify-entry.mjs')],
  outfile: out,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: ['node20'],
  legalComments: 'none',
  // Netlify lit cette declaration telle quelle pour router /api/* vers la fonction.
  footer: { js: 'export const config = { path: "/api/*" };' },
  banner: {
    js: [
      '// FICHIER GENERE par "npm run build:function" (backend/scripts/build-function.js) : ne pas modifier a la main.',
      "import { createRequire as __azCreateRequire } from 'node:module';",
      'const require = __azCreateRequire(import.meta.url);'
    ].join('\n')
  }
});
console.log(`Fonction assemblee : netlify/functions/api.mjs (${Math.round(fs.statSync(out).size / 1024)} Ko)`);
