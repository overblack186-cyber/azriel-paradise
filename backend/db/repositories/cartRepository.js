/**
 * db/repositories/cartRepository.js
 * ----------------------------------------------------------------------------
 * Panier persistant des utilisateurs connectes. Le prix n'est jamais stocke
 * ici : il est toujours relu dans la table products.
 * (Les visiteurs non connectes gardent un panier local dans le navigateur,
 * fusionne dans ce panier a la connexion via POST /api/cart/merge.)
 * ----------------------------------------------------------------------------
 */

const db = require('../database');

const MAX_QTY = 99;

function list(userId) {
  return db.all(
    `SELECT c.product_id, c.quantity, p.title, p.price, p.old_price, p.image_url, p.stock, p.status,
            p.subcategory, p.weight, p.length, p.width, p.height, p.seller_id
     FROM cart_items c JOIN products p ON p.id = c.product_id
     WHERE c.user_id = ? ORDER BY c.added_at`,
    [userId]
  );
}

function setQuantity(userId, productId, quantity) {
  db.run(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity`,
    [userId, productId, Math.min(MAX_QTY, quantity)]
  );
}

function addQuantity(userId, productId, quantity) {
  db.run(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = MIN(?, cart_items.quantity + excluded.quantity)`,
    [userId, productId, Math.min(MAX_QTY, quantity), MAX_QTY]
  );
}

function remove(userId, productId) {
  return db.run('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [userId, productId]).changes;
}

function clear(userId) {
  db.run('DELETE FROM cart_items WHERE user_id = ?', [userId]);
}

module.exports = { list, setQuantity, addQuantity, remove, clear, MAX_QTY };
