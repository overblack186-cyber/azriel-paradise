/**
 * routes/memory.js
 * ----------------------------------------------------------------------------
 * Expose la "memoire" persistante cote base de donnees :
 *   GET    /api/memory/searches?sessionId=...   (utilisateur connecte, ou invite par sessionId)
 *   DELETE /api/memory/searches        { sessionId? }
 *   POST   /api/memory/viewed          { productTitle, sessionId? }
 *   GET    /api/memory/viewed?sessionId=...
 *   GET    /api/memory/preferences     (connecte) - voir aussi /api/account/preferences
 *   GET    /api/memory/favorites       (connecte) - voir aussi /api/favorites
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const memoryRepo = require('../db/repositories/memoryRepository');
const userRepo = require('../db/repositories/userRepository');
const favoriteRepo = require('../db/repositories/favoriteRepository');

// SECURITE : l'utilisateur est celui de la SESSION (cookie HttpOnly). L'ancien
// parametre "phoneKey" envoye par le navigateur permettait de lire ou modifier
// les donnees de n'importe quel compte ; il est desormais ignore.
const resolveUser = (req) => req.user || null;
const { requireAuth } = require('../middleware/auth');

router.get('/searches', (req, res) => {
  const user = resolveUser(req);
  const rows = memoryRepo.getRecentSearches({ userId: user ? user.id : null, sessionId: req.query.sessionId });
  res.json({ searches: rows.map(r => r.query) });
});

router.delete('/searches', (req, res) => {
  const user = resolveUser(req);
  if (!user && !req.body.sessionId) return res.status(400).json({ error: 'sessionId requis.' });
  memoryRepo.clearSearchHistory({ userId: user ? user.id : null, sessionId: req.body.sessionId });
  res.json({ ok: true });
});

router.post('/viewed', (req, res) => {
  const { productTitle, sessionId } = req.body;
  if (!productTitle) return res.status(400).json({ error: 'productTitle requis.' });
  const user = resolveUser(req);
  if (user && !userRepo.getPreferences(user.id).personalization) return res.json({ ok: true, skipped: true });
  memoryRepo.logViewedProduct({ userId: user ? user.id : null, sessionId, productTitle });
  res.json({ ok: true });
});

router.get('/viewed', (req, res) => {
  const user = resolveUser(req);
  const rows = memoryRepo.getRecentlyViewed({ userId: user ? user.id : null, sessionId: req.query.sessionId });
  res.json({ viewed: rows.map(r => r.product_title) });
});

// Preferences et favoris : routes conservees pour compatibilite, desormais
// reservees a l'utilisateur connecte. Routes principales : /api/account/preferences
// et /api/favorites.
router.get('/preferences', requireAuth, (req, res) => {
  res.json({ preferences: userRepo.getPreferences(req.user.id) });
});

router.get('/favorites', requireAuth, (req, res) => {
  res.json({ favorites: favoriteRepo.list(req.user.id).map(f => f.product_title) });
});

module.exports = router;
