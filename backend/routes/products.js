/**
 * routes/products.js  (lecture publique du catalogue)
 * ----------------------------------------------------------------------------
 * GET /api/products                 -> catalogue publie (filtres : category, promo, q)
 * GET /api/products/categories      -> categories actives
 * GET /api/products/item/:id        -> fiche produit + suggestions de la meme categorie
 * GET /api/products/:category       -> produits d'une categorie (route historique)
 *
 * Seuls les produits publies (status 'active', vendeur actif) sont visibles.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const productRepo = require('../db/repositories/productRepository');
const { parseId, } = require('../lib/validate');
const { notFound } = require('../lib/http');

router.get('/', (req, res) => {
  let products = productRepo.getAll();
  const { category, promo } = req.query;
  if (typeof category === 'string' && category && category !== 'all') {
    products = products.filter(p => p.category === category);
  }
  if (promo === 'true') products = products.filter(p => p.is_promo || p.old_price);
  res.json({ products });
});

router.get('/categories', (req, res) => {
  res.json({ categories: productRepo.listCategories() });
});

router.get('/item/:id', (req, res) => {
  const product = productRepo.getPublicById(parseId(req.params.id));
  if (!product) throw notFound('Produit introuvable.');
  const related = productRepo.getByCategory(product.category).filter(p => p.id !== product.id).slice(0, 4);
  res.json({ product, related });
});

router.get('/:category', (req, res) => {
  res.json({ products: productRepo.getByCategory(req.params.category) });
});

module.exports = router;
