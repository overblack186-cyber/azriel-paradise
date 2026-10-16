/**
 * services/orderService.js
 * ----------------------------------------------------------------------------
 * Cycle de vie des commandes.
 *
 * Creation (createFromCart) - tout se passe dans UNE transaction :
 *   1. Anti-doublon : meme cle d'idempotence => on renvoie la commande deja
 *      creee au lieu d'en creer une seconde (double clic, reseau instable).
 *   2. Lecture du panier COTE SERVEUR, prix relus dans la table products.
 *   3. Verification : produit publie, stock suffisant.
 *   4. Frais de livraison calcules cote serveur (services/shipping.js).
 *   5. Decrement conditionnel du stock (UPDATE ... WHERE stock >= qte) :
 *      deux achats simultanes du dernier article ne peuvent pas reussir tous
 *      les deux.
 *   6. Creation de la commande, des lignes et de l'historique ; panier vide.
 *
 * Statuts et transitions autorisees (voir TRANSITIONS) :
 *   pending_payment -> paid (uniquement par confirmation de paiement), cancelled
 *   paid            -> processing, cancelled
 *   processing      -> shipped, cancelled
 *   shipped         -> delivered
 * Le passage a "paid" ne peut JAMAIS venir du navigateur : seulement du
 * webhook Wave verifie ou d'une confirmation manuelle par un administrateur.
 * ----------------------------------------------------------------------------
 */

const crypto = require('crypto');
const db = require('../db/database');
const cartRepo = require('../db/repositories/cartRepository');
const { computeShipping, ShippingError } = require('./shipping');
const { notify } = require('./audit');
const { HttpError, badRequest, conflict, notFound } = require('../lib/http');

const STATUS_LABELS = {
  pending_payment: 'En attente de paiement',
  paid: 'Payée',
  processing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée'
};

const TRANSITIONS = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

function generateReference() {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `AP-${date}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function getOrder(orderId) {
  const order = db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) return null;
  order.items = db.all('SELECT * FROM order_items WHERE order_id = ? ORDER BY id', [orderId]);
  order.history = db.all(
    `SELECT h.from_status, h.to_status, h.source, h.note, h.created_at, u.username AS changed_by_username
     FROM order_status_history h LEFT JOIN users u ON u.id = h.changed_by
     WHERE h.order_id = ? ORDER BY h.id`,
    [orderId]
  );
  order.status_label = STATUS_LABELS[order.status];
  return order;
}

function getOrderByReference(reference) {
  const row = db.get('SELECT id FROM orders WHERE reference = ?', [reference]);
  return row ? getOrder(row.id) : null;
}

function listForUser(userId) {
  return db.all(
    `SELECT o.*, (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o WHERE o.user_id = ? ORDER BY o.id DESC`,
    [userId]
  ).map(o => ({ ...o, status_label: STATUS_LABELS[o.status] }));
}

/** Commandes contenant au moins un article du vendeur ; seules SES lignes sont renvoyees. */
function listForSeller(sellerId) {
  const orders = db.all(
    `SELECT DISTINCT o.id, o.reference, o.status, o.payment_status, o.delivery_mode, o.customer_name,
            o.customer_phone, o.delivery_address, o.created_at
     FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE i.seller_id = ? ORDER BY o.id DESC`,
    [sellerId]
  );
  return orders.map(o => {
    const items = db.all('SELECT product_id, title, unit_price, quantity FROM order_items WHERE order_id = ? AND seller_id = ?', [o.id, sellerId]);
    // Les coordonnees du client ne sont communiquees au vendeur qu'une fois la commande payee.
    const paid = o.payment_status === 'paid';
    return {
      ...o,
      customer_name: paid ? o.customer_name : null,
      customer_phone: paid ? o.customer_phone : null,
      delivery_address: paid ? o.delivery_address : null,
      status_label: STATUS_LABELS[o.status],
      items,
      seller_total: items.reduce((s, it) => s + it.unit_price * it.quantity, 0)
    };
  });
}

function adminList({ status, q = '', limit = 50, offset = 0 } = {}) {
  const where = ['1=1'];
  const params = [];
  if (status) { where.push('o.status = ?'); params.push(status); }
  if (q) {
    where.push("(o.reference LIKE ? ESCAPE '\\' OR o.customer_name LIKE ? ESCAPE '\\' OR o.customer_phone LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\')");
    const l = `%${q.replace(/[%_]/g, m => '\\' + m)}%`;
    params.push(l, l, l, l);
  }
  const rows = db.all(
    `SELECT o.*, u.username, (SELECT COUNT(*) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o LEFT JOIN users u ON u.id = o.user_id
     WHERE ${where.join(' AND ')} ORDER BY o.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  ).map(o => ({ ...o, status_label: STATUS_LABELS[o.status] }));
  const { total } = db.get(`SELECT COUNT(*) AS total FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE ${where.join(' AND ')}`, params);
  return { total, orders: rows };
}

/** Devis du panier (sous-total, frais, total) calcule cote serveur, sans rien creer. */
function quote(userId, deliveryMode) {
  const lines = cartRepo.list(userId);
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  let shipping = null;
  let shippingError = null;
  if (deliveryMode && lines.length) {
    try { shipping = computeShipping(lines, deliveryMode).fee; } catch (e) {
      if (e instanceof ShippingError) shippingError = e.message; else throw e;
    }
  }
  return { subtotal, shippingFee: shipping, shippingError, total: shipping === null ? null : subtotal + shipping };
}

function createFromCart(user, { deliveryMode, customerName, customerPhone, deliveryAddress, notes, idempotencyKey }) {
  return db.transaction(() => {
    if (idempotencyKey) {
      const existing = db.get('SELECT id FROM orders WHERE user_id = ? AND idempotency_key = ?', [user.id, idempotencyKey]);
      if (existing) return { order: getOrder(existing.id), duplicate: true };
    }

    const lines = cartRepo.list(user.id);
    if (!lines.length) throw badRequest('Votre panier est vide.');

    const problems = [];
    for (const l of lines) {
      if (l.status !== 'active') problems.push(`« ${l.title} » n’est plus disponible.`);
      else if (l.stock < l.quantity) problems.push(`Stock insuffisant pour « ${l.title} » (${l.stock} disponible(s)).`);
      if (l.seller_id && l.seller_id === user.id) problems.push(`Vous ne pouvez pas acheter votre propre produit « ${l.title} ».`);
    }
    if (problems.length) throw new HttpError(409, problems.join(' '), 'CART_INVALID');

    let shipping;
    try {
      shipping = computeShipping(lines, deliveryMode);
    } catch (e) {
      if (e instanceof ShippingError) throw badRequest(e.message, { deliveryMode: e.message });
      throw e;
    }

    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const total = subtotal + shipping.fee;

    for (const l of lines) {
      const r = db.run(
        "UPDATE products SET stock = stock - ?, in_stock = CASE WHEN stock - ? > 0 THEN 1 ELSE 0 END, updated_at = datetime('now') WHERE id = ? AND stock >= ? AND status = 'active'",
        [l.quantity, l.quantity, l.product_id, l.quantity]
      );
      if (r.changes !== 1) throw conflict(`Stock insuffisant pour « ${l.title} ».`, 'OUT_OF_STOCK');
    }

    const reference = generateReference();
    const ins = db.run(
      `INSERT INTO orders (reference, user_id, status, payment_status, payment_method, delivery_mode, subtotal,
         shipping_fee, total, customer_name, customer_phone, delivery_address, notes, idempotency_key)
       VALUES (?, ?, 'pending_payment', 'unpaid', 'wave', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [reference, user.id, deliveryMode, subtotal, shipping.fee, total, customerName, customerPhone,
        deliveryAddress || null, notes || null, idempotencyKey || null]
    );
    const orderId = ins.lastInsertRowid;
    for (const l of lines) {
      db.run(
        `INSERT INTO order_items (order_id, product_id, seller_id, title, image_url, unit_price, quantity, subcategory)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, l.product_id, l.seller_id, l.title, l.image_url, l.price, l.quantity, l.subcategory]
      );
    }
    db.run(
      "INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, source, note) VALUES (?, NULL, 'pending_payment', ?, 'buyer', 'Commande créée')",
      [orderId, user.id]
    );
    cartRepo.clear(user.id);
    notify(user.id, { type: 'order_created', title: `Commande ${reference} enregistrée`, body: `Total : ${total.toLocaleString('fr-FR')} FCFA. En attente de paiement.`, link: `#/orders/${orderId}` });
    return { order: getOrder(orderId), duplicate: false };
  });
}

/**
 * Change le statut d'une commande en respectant les transitions autorisees.
 * Une annulation remet les articles en stock.
 */
function changeStatus(orderId, toStatus, { by = null, source = 'admin', note = null } = {}) {
  return db.transaction(() => {
    const order = db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) throw notFound('Commande introuvable.');
    if (!TRANSITIONS[order.status] || !TRANSITIONS[order.status].includes(toStatus)) {
      throw conflict(`Transition impossible : « ${STATUS_LABELS[order.status]} » → « ${STATUS_LABELS[toStatus] || toStatus} ».`, 'INVALID_TRANSITION');
    }
    if (toStatus === 'paid' && !['webhook', 'admin_payment'].includes(source)) {
      throw conflict('Le paiement doit être confirmé par le prestataire ou par un administrateur.', 'PAYMENT_REQUIRED');
    }

    if (toStatus === 'cancelled') {
      const items = db.all('SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL', [orderId]);
      items.forEach(it => db.run(
        "UPDATE products SET stock = stock + ?, in_stock = 1, updated_at = datetime('now') WHERE id = ?",
        [it.quantity, it.product_id]
      ));
    }

    const paidSql = toStatus === 'paid' ? ", payment_status = 'paid', paid_at = datetime('now')" : '';
    db.run(`UPDATE orders SET status = ?${paidSql}, updated_at = datetime('now') WHERE id = ?`, [toStatus, orderId]);
    db.run(
      'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, source, note) VALUES (?, ?, ?, ?, ?, ?)',
      [orderId, order.status, toStatus, by, source === 'admin_payment' ? 'admin' : source, note]
    );
    if (toStatus === 'paid') {
      const sellers = db.all(
        'SELECT seller_id, SUM(unit_price * quantity) AS amount, SUM(quantity) AS qty FROM order_items WHERE order_id = ? AND seller_id IS NOT NULL GROUP BY seller_id',
        [orderId]
      );
      sellers.forEach(s => notify(s.seller_id, {
        type: 'seller_sale', title: `Nouvelle vente payée (${order.reference})`,
        body: `${s.qty} article(s) – ${s.amount.toLocaleString('fr-FR')} FCFA`, link: '#/seller'
      }));
    }
    notify(order.user_id, {
      type: 'order_status',
      title: `Commande ${order.reference} : ${STATUS_LABELS[toStatus]}`,
      body: note || null,
      link: `#/orders/${orderId}`
    });
    return getOrder(orderId);
  });
}

/**
 * Enregistre un paiement confirme (webhook Wave verifie, ou confirmation
 * manuelle par un admin) et passe la commande a "paid". Idempotent : un
 * meme evenement recu deux fois ne fait rien la seconde fois.
 */
function markPaid(orderId, { provider, providerRef = null, amount, by = null, source = 'webhook', note = null }) {
  return db.transaction(() => {
    const order = db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) throw notFound('Commande introuvable.');
    if (order.payment_status === 'paid') return { order: getOrder(orderId), alreadyPaid: true };
    if (order.status !== 'pending_payment') {
      throw conflict(`Commande « ${STATUS_LABELS[order.status]} » : paiement non applicable.`, 'INVALID_TRANSITION');
    }
    if (Number(amount) !== Number(order.total)) {
      throw conflict(`Montant reçu (${amount}) différent du total de la commande (${order.total}).`, 'AMOUNT_MISMATCH');
    }
    const existing = providerRef ? db.get('SELECT * FROM payments WHERE provider_ref = ?', [providerRef]) : null;
    if (existing) {
      db.run("UPDATE payments SET status = 'succeeded', confirmed_by = ?, updated_at = datetime('now') WHERE id = ?", [by, existing.id]);
    } else {
      db.run(
        "INSERT INTO payments (order_id, provider, provider_ref, amount, status, confirmed_by) VALUES (?, ?, ?, ?, 'succeeded', ?)",
        [orderId, provider, providerRef, amount, by]
      );
    }
    const updated = changeStatus(orderId, 'paid', { by, source: source === 'admin' ? 'admin_payment' : 'webhook', note });
    return { order: updated, alreadyPaid: false };
  });
}

module.exports = {
  STATUS_LABELS, TRANSITIONS, getOrder, getOrderByReference, listForUser, listForSeller, adminList,
  quote, createFromCart, changeStatus, markPaid
};
