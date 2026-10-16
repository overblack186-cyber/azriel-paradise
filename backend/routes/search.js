/**
 * routes/search.js
 * ----------------------------------------------------------------------------
 * GET /api/search?q=...&category=...&minPrice=...&maxPrice=...&inStockOnly=...
 * GET /api/search/suggest?q=...
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const productRepo = require('../db/repositories/productRepository');
const memoryRepo = require('../db/repositories/memoryRepository');
const searchEngine = require('../ai/nlu/searchEngine');
const db = require('../db/database');

/** Respecte le reglage Confidentialite > Personnalisation de l'utilisateur connecte. */
function personalizationAllowed(req) {
  if (!req.user) return true;
  const p = db.get('SELECT personalization FROM user_preferences WHERE user_id = ?', [req.user.id]);
  return !p || !!p.personalization;
}

router.get('/suggest', (req, res) => {
  const products = productRepo.getAll();
  const suggestions = searchEngine.suggest(products, req.query.q || '');
  res.json({ suggestions });
});

router.get('/', (req, res) => {
  try {
    const { q = '', category = 'all', minPrice, maxPrice, inStockOnly, brand, sessionId } = req.query;
    if (typeof q !== 'string' || q.length > 200) return res.status(400).json({ error: 'Recherche invalide.' });
    const products = productRepo.getAll();
    const { results, correctedFrom, effectiveQuery } = searchEngine.search(products, {
      query: q,
      category,
      brand,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      inStockOnly: inStockOnly === 'true'
    });

    if (q && q.trim().length >= 2 && personalizationAllowed(req)) {
      const user = req.user || null;
      memoryRepo.logSearch({
        userId: user ? user.id : null,
        sessionId: sessionId || null,
        query: q,
        correctedTo: correctedFrom,
        resultsCount: results.length
      });
    }

    res.json({ results, correctedFrom, effectiveQuery, count: results.length });
  } catch (err) {
    console.error('[GET /api/search]', err);
    res.status(500).json({ error: 'Erreur interne.' });
  }
});

module.exports = router;
