/**
 * services/audit.js
 * ----------------------------------------------------------------------------
 * Journal des actions administratives (qui, quoi, sur quoi, quand) et
 * notifications internes aux utilisateurs.
 * Les details journalises ne contiennent jamais de mot de passe ni de jeton.
 * ----------------------------------------------------------------------------
 */

const db = require('../db/database');

function logAdmin(req, action, targetType = null, targetId = null, details = null) {
  db.run(
    'INSERT INTO admin_logs (admin_id, action, target_type, target_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user ? req.user.id : null, action, targetType, targetId,
      details ? JSON.stringify(details).slice(0, 2000) : null, req.ip || null]
  );
}

function listAdminLogs({ limit = 100, offset = 0, targetType, targetId } = {}) {
  const where = ['1=1'];
  const params = [];
  if (targetType) { where.push('l.target_type = ?'); params.push(targetType); }
  if (targetId) { where.push('l.target_id = ?'); params.push(targetId); }
  return db.all(
    `SELECT l.*, u.username AS admin_username FROM admin_logs l LEFT JOIN users u ON u.id = l.admin_id
     WHERE ${where.join(' AND ')} ORDER BY l.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  ).map(r => ({ ...r, details: r.details ? JSON.parse(r.details) : null }));
}

// Type de notification -> preference qui permet de la desactiver.
// Les types absents (security, seller, product) sont essentiels : toujours envoyes.
const PREF_FOR_TYPE = {
  order_created: 'notif_orders',
  order_status: 'notif_orders',
  seller_sale: 'notif_seller',
  favorite_price: 'notif_favorites',
  favorite_stock: 'notif_favorites'
};

/** Cree une notification si l'utilisateur ne l'a pas desactivee. */
function notify(userId, { type, title, body = null, link = null }) {
  if (!userId) return;
  const pref = PREF_FOR_TYPE[type];
  if (pref) {
    const prefs = db.get(`SELECT ${pref} AS on_ FROM user_preferences WHERE user_id = ?`, [userId]);
    if (prefs && !prefs.on_) return;
  }
  db.run('INSERT INTO notifications (user_id, type, title, body, link) VALUES (?, ?, ?, ?, ?)', [userId, type, title, body, link]);
}

/**
 * Alertes favoris : previent les utilisateurs qui ont ce produit en favori
 * d'une baisse de prix ou d'un retour en stock. Appele apres chaque
 * modification de produit (vendeur ou admin).
 */
function notifyFavoriteWatchers(before, after) {
  if (!before || !after || after.status !== 'active') return;
  const priceDrop = after.price < before.price;
  const backInStock = before.stock === 0 && after.stock > 0;
  if (!priceDrop && !backInStock) return;
  const watchers = db.all('SELECT user_id FROM favorites WHERE product_id = ?', [after.id]);
  for (const { user_id } of watchers) {
    if (priceDrop) {
      notify(user_id, {
        type: 'favorite_price', title: `Baisse de prix : ${after.title}`,
        body: `${before.price.toLocaleString('fr-FR')} → ${after.price.toLocaleString('fr-FR')} FCFA`, link: `#/product/${after.id}`
      });
    } else {
      notify(user_id, { type: 'favorite_stock', title: `De retour en stock : ${after.title}`, link: `#/product/${after.id}` });
    }
  }
}

module.exports = { logAdmin, listAdminLogs, notify, notifyFavoriteWatchers };
