/**
 * scripts/build-frontend.js  ->  npm run build:front
 * 1. Genere frontend/js/catalog-data.js depuis le catalogue de base
 *    (src/data/catalog.js) : utilise par l'apercu ouvert sans serveur.
 * 2. Regroupe les modules du frontend en un seul fichier frontend/js/app.bundle.js,
 *    qui fonctionne en ligne ET par double-clic sur "Azriel Paradise.html".
 * A relancer apres toute modification de frontend/js/*.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { CATEGORIES, PRODUCTS, INITIAL_STOCK } from '../src/data/catalog.js';
import { listModes } from '../src/services/shipping.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8'));
const FRONT = path.join(here, '..', '..', 'frontend', 'js');

// Les produits masques (a verifier) ne sont pas montres dans l'apercu.
const products = PRODUCTS.map((p, i) => ({ ...p, _id: i + 1 })).filter(p => (p.status || 'active') === 'active').map((p) => ({
  id: p._id, title: p.title, category: p.category, subcategory: p.subcategory, brand: p.brand, price: p.price,
  old_price: null, is_promo: 0, stock: INITIAL_STOCK, in_stock: 1, status: 'active', description: p.description,
  image_url: p.image_url, images: p.image_url ? [{ id: null, url: p.image_url }] : [],
  weight: p.weight, length: p.length, width: p.width, height: p.height, seller: null
}));
const categories = CATEGORIES.map((c, i) => ({
  id: i + 1, slug: c.slug, name: c.name, position: c.position, active: true,
  product_count: products.filter(p => p.category === c.slug).length
}));

fs.writeFileSync(path.join(FRONT, 'catalog-data.js'),
  '// FICHIER GENERE par backend/scripts/build-frontend.js : ne pas modifier a la main.\n' +
  '// Catalogue de base (identique au remplissage initial de la base de donnees).\n' +
  `export const CATALOG = ${JSON.stringify({ version: pkg.version, supportWhatsapp: '2250173176867', categories, products, shippingModes: listModes() }, null, 2)};\n`);

buildSync({
  entryPoints: [path.join(FRONT, 'app.js')],
  outfile: path.join(FRONT, 'app.bundle.js'),
  bundle: true, format: 'iife', target: ['es2020'], charset: 'utf8', legalComments: 'none',
  banner: { js: '// FICHIER GENERE par "npm run build:front" a partir de frontend/js/*.js : ne pas modifier a la main.' }
});
console.log(`Frontend construit : js/app.bundle.js (${Math.round(fs.statSync(path.join(FRONT, 'app.bundle.js')).size / 1024)} Ko).`);
