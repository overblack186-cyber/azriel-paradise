/**
 * scripts/build-frontend.js  ->  npm run build:front
 * ----------------------------------------------------------------------------
 * 1. Genere frontend/js/catalog-data.js a partir du catalogue de base
 *    (db/catalogSeed.js) et du bareme de livraison : c'est le catalogue
 *    affiche en mode apercu (fichier ouvert sans serveur). Une seule source
 *    de verite, aucune donnee inventee.
 * 2. Regroupe tous les modules du frontend en un seul fichier classique
 *    frontend/js/app.bundle.js, ouvrable par double-clic (les navigateurs
 *    bloquent les modules JavaScript charges depuis un fichier local).
 *
 * A relancer apres toute modification des fichiers frontend/js/*.
 * ----------------------------------------------------------------------------
 */

const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { CATEGORIES, PRODUCTS, INITIAL_STOCK } = require('../db/catalogSeed');
const { listModes } = require('../services/shipping');
const pkg = require('../package.json');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const FRONT = path.join(__dirname, '..', '..', 'frontend', 'js');

const products = PRODUCTS.map((p, i) => ({
  id: i + 1,
  title: p.title,
  category: p.category,
  subcategory: p.subcategory,
  brand: p.brand,
  price: p.price,
  old_price: null,
  is_promo: 0,
  stock: INITIAL_STOCK,
  in_stock: 1,
  status: 'active',
  description: p.description,
  image_url: p.image_url,
  images: p.image_url ? [{ id: null, url: p.image_url }] : [],
  weight: p.weight, length: p.length, width: p.width, height: p.height,
  seller: null
}));

const categories = CATEGORIES.map((c, i) => ({
  id: i + 1, slug: c.slug, name: c.name, position: c.position, active: 1,
  product_count: products.filter(p => p.category === c.slug).length
}));

const data = {
  version: pkg.version,
  supportWhatsapp: process.env.WHATSAPP_NUMBER || '2250103434830',
  categories,
  products,
  shippingModes: listModes()
};

fs.writeFileSync(
  path.join(FRONT, 'catalog-data.js'),
  '// FICHIER GENERE par backend/scripts/build-frontend.js : ne pas modifier a la main.\n' +
  '// Catalogue de base (identique au premier remplissage de la base de donnees).\n' +
  `export const CATALOG = ${JSON.stringify(data, null, 2)};\n`
);

esbuild.buildSync({
  entryPoints: [path.join(FRONT, 'app.js')],
  outfile: path.join(FRONT, 'app.bundle.js'),
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  charset: 'utf8',
  legalComments: 'none',
  banner: { js: '// FICHIER GENERE par "npm run build:front" a partir de frontend/js/*.js : ne pas modifier a la main.' }
});

const size = fs.statSync(path.join(FRONT, 'app.bundle.js')).size;
console.log(`Frontend construit : js/app.bundle.js (${Math.round(size / 1024)} Ko), ${products.length} produits dans l'apercu.`);
