/**
 * db/repositories/favoriteRepository.js
 * ----------------------------------------------------------------------------
 * Favoris, toujours rattaches a un utilisateur authentifie (user_id issu de
 * la session cote serveur, jamais d'un identifiant envoye par le navigateur).
 * Le titre du produit est conserve pour ai/recommendationEngine.js.
 * ----------------------------------------------------------------------------
 */

const db = require('../database');

function add(userId, productId) {
  const p = db.get('SELECT id, title FROM products WHERE id = ?', [productId]);
  if (!p) return false;
  db.run(
    'INSERT OR IGNORE INTO favorites (user_id, product_title, product_id) VALUES (?, ?, ?)',
    [userId, p.title, p.id]
  );
  return true;
}

function remove(userId, productId) {
  return db.run('DELETE FROM favorites WHERE user_id = ? AND product_id = ?', [userId, productId]).changes;
}

/** Utilise par le moteur de recommandations : [{ product_title, created_at }] */
function list(userId) {
  return db.all(
    'SELECT product_title, product_id, created_at FROM favorites WHERE user_id = ? ORDER BY id DESC',
    [userId]
  );
}

function ids(userId) {
  return db.all('SELECT product_id FROM favorites WHERE user_id = ? AND product_id IS NOT NULL', [userId]).map(r => r.product_id);
}

function clear(userId) {
  db.run('DELETE FROM favorites WHERE user_id = ?', [userId]);
}

module.exports = { add, remove, list, ids, clear };
