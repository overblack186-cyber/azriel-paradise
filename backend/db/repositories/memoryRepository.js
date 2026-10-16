/**
 * db/repositories/memoryRepository.js
 * ----------------------------------------------------------------------------
 * "Memoire" cote base de donnees : historique de recherche et produits
 * consultes. Fonctionne aussi bien pour un visiteur invite (via session_id,
 * genere cote frontend et stocke dans un cookie/localStorage juste comme
 * identifiant, aucune donnee sensible) que pour un utilisateur connecte
 * (via user_id).
 * ----------------------------------------------------------------------------
 */

const db = require('../database');

function logSearch({ userId = null, sessionId = null, query, correctedTo = null, resultsCount = 0 }) {
  db.run(
    'INSERT INTO search_history (user_id, session_id, query, corrected_to, results_count) VALUES (?, ?, ?, ?, ?)',
    [userId, sessionId, query, correctedTo, resultsCount]
  );
}

function getRecentSearches({ userId = null, sessionId = null }, limit = 8) {
  if (userId) {
    return db.all(
      'SELECT DISTINCT query FROM search_history WHERE user_id = ? ORDER BY id DESC LIMIT ?',
      [userId, limit]
    );
  }
  return db.all(
    'SELECT DISTINCT query FROM search_history WHERE session_id = ? ORDER BY id DESC LIMIT ?',
    [sessionId, limit]
  );
}

function clearSearchHistory({ userId = null, sessionId = null }) {
  if (userId) db.run('DELETE FROM search_history WHERE user_id = ?', [userId]);
  else db.run('DELETE FROM search_history WHERE session_id = ?', [sessionId]);
}

function logViewedProduct({ userId = null, sessionId = null, productTitle }) {
  db.run(
    'INSERT INTO viewed_products (user_id, session_id, product_title) VALUES (?, ?, ?)',
    [userId, sessionId, productTitle]
  );
}

function getRecentlyViewed({ userId = null, sessionId = null }, limit = 6) {
  if (userId) {
    return db.all(
      'SELECT DISTINCT product_title FROM viewed_products WHERE user_id = ? ORDER BY id DESC LIMIT ?',
      [userId, limit]
    );
  }
  return db.all(
    'SELECT DISTINCT product_title FROM viewed_products WHERE session_id = ? ORDER BY id DESC LIMIT ?',
    [sessionId, limit]
  );
}

/** Produits les plus consultes tous utilisateurs confondus (utilise par le
 *  RecommendationEngine pour "produits populaires"). Purement base sur les
 *  vraies consultations enregistrees - pas une estimation. */
function getMostViewedProducts(limit = 8) {
  return db.all(
    `SELECT product_title, COUNT(*) as views
     FROM viewed_products
     GROUP BY product_title
     ORDER BY views DESC, MAX(id) DESC
     LIMIT ?`,
    [limit]
  );
}

/** Termes de recherche les plus frequents (utilise pour detecter des tendances) */
function getMostSearchedTerms(limit = 10) {
  return db.all(
    `SELECT query, COUNT(*) as occurrences
     FROM search_history
     GROUP BY query
     ORDER BY occurrences DESC, MAX(id) DESC
     LIMIT ?`,
    [limit]
  );
}

module.exports = {
  logSearch, getRecentSearches, clearSearchHistory,
  logViewedProduct, getRecentlyViewed,
  getMostViewedProducts, getMostSearchedTerms
};
