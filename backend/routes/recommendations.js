/**
 * routes/recommendations.js
 * ----------------------------------------------------------------------------
 *   GET /api/recommendations/similar/:productTitle
 *   GET /api/recommendations/popular
 *   GET /api/recommendations/new-arrivals
 *   GET /api/recommendations/recently-viewed?sessionId=...
 *   GET /api/recommendations/from-favorites
 *   GET /api/recommendations/from-searches?sessionId=...
 *   GET /api/recommendations/personalized?sessionId=...
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const rec = require('../ai/recommendationEngine');

// Utilisateur de la session (le parametre phoneKey n'est plus pris en compte).
const resolveUser = (req) => req.user || null;

router.get('/similar/:productTitle', (req, res) => {
  const limit = parseInt(req.query.limit) || 4;
  res.json({ products: rec.getSimilarProducts(decodeURIComponent(req.params.productTitle), limit) });
});

router.get('/popular', (req, res) => {
  const limit = parseInt(req.query.limit) || 6;
  res.json({ products: rec.getPopularProducts(limit) });
});

router.get('/new-arrivals', (req, res) => {
  const limit = parseInt(req.query.limit) || 6;
  res.json({ products: rec.getNewArrivals(limit) });
});

router.get('/recently-viewed', (req, res) => {
  const user = resolveUser(req);
  const limit = parseInt(req.query.limit) || 6;
  res.json({ products: rec.getRecentlyViewed({ userId: user ? user.id : null, sessionId: req.query.sessionId }, limit) });
});

router.get('/from-favorites', (req, res) => {
  const user = resolveUser(req);
  if (!user) return res.status(401).json({ error: 'Connexion requise.' });
  const limit = parseInt(req.query.limit) || 6;
  res.json({ products: rec.getRecommendationsFromFavorites(user.id, limit) });
});

router.get('/from-searches', (req, res) => {
  const user = resolveUser(req);
  const limit = parseInt(req.query.limit) || 6;
  res.json({ products: rec.getRecommendationsFromSearches({ userId: user ? user.id : null, sessionId: req.query.sessionId }, limit) });
});

router.get('/personalized', (req, res) => {
  const user = resolveUser(req);
  const limit = parseInt(req.query.limit) || 8;
  res.json({ products: rec.getPersonalizedRecommendations({ userId: user ? user.id : null, sessionId: req.query.sessionId }, limit) });
});

module.exports = router;
