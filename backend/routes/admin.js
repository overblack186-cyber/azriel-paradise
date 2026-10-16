/**
 * routes/admin.js  (role "admin" OBLIGATOIRE, verifie cote serveur sur CHAQUE route)
 * ----------------------------------------------------------------------------
 * Tableau de bord
 *   GET    /api/admin/stats
 * Utilisateurs
 *   GET    /api/admin/users?q=&role=&status=&sellerStatus=&limit=&offset=
 *   GET    /api/admin/users/:id
 *   PATCH  /api/admin/users/:id/status   { status: active|suspended|banned, reason?, days? }
 *   PATCH  /api/admin/users/:id/seller   { action: approve|reject|revoke, reason? }
 *   POST   /api/admin/users/:id/reset-link   -> lien de reinitialisation a transmettre
 *   DELETE /api/admin/users/:id          { confirm: "<nom d'utilisateur>" }  (anonymisation)
 * Produits
 *   GET    /api/admin/products?q=&status=&sellerId=
 *   POST   /api/admin/products           -> produit de la plateforme
 *   PATCH  /api/admin/products/:id       -> modifier n'importe quel produit
 *   PATCH  /api/admin/products/:id/status { status: active|hidden|blocked }
 *   DELETE /api/admin/products/:id       { confirm: true }  (definitif si jamais commande, sinon retrait)
 * Categories
 *   GET    /api/admin/categories
 *   POST   /api/admin/categories         { slug, name, position? }
 *   PATCH  /api/admin/categories/:id     { name?, position?, active? }
 * Commandes et paiements
 *   GET    /api/admin/orders?status=&q=
 *   GET    /api/admin/orders/:id
 *   PATCH  /api/admin/orders/:id/status  { status, note? }
 *   POST   /api/admin/orders/:id/confirm-payment { reference?, note? }   (paiement Wave manuel verifie)
 *   GET    /api/admin/payments
 * Journal
 *   GET    /api/admin/logs
 *
 * Regles de protection :
 *   - un administrateur ne peut ni suspendre, ni bannir, ni supprimer, ni
 *     modifier un AUTRE administrateur ou lui-meme depuis l'API (seul le
 *     script scripts/create-admin.js gere les administrateurs) ;
 *   - chaque action est journalisee dans admin_logs.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const db = require('../db/database');
const userRepo = require('../db/repositories/userRepository');
const productRepo = require('../db/repositories/productRepository');
const sessionRepo = require('../db/repositories/sessionRepository');
const memoryRepo = require('../db/repositories/memoryRepository');
const orderService = require('../services/orderService');
const { logAdmin, listAdminLogs, notify, notifyFavoriteWatchers } = require('../services/audit');
const { requireAdmin } = require('../middleware/auth');
const { v, validate, parseId } = require('../lib/validate');
const { badRequest, notFound, forbidden, conflict } = require('../lib/http');

router.use(requireAdmin);

const page = (req) => ({
  limit: Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50)),
  offset: Math.max(0, parseInt(req.query.offset, 10) || 0)
});

/** Cible modifiable : existe, n'est pas supprimee, n'est pas un admin, n'est pas soi-meme. */
function targetUser(req) {
  const user = userRepo.getById(parseId(req.params.id));
  if (!user || user.status === 'deleted') throw notFound('Utilisateur introuvable.');
  if (user.id === req.user.id) throw forbidden('Vous ne pouvez pas effectuer cette action sur votre propre compte.');
  if (user.role === 'admin') throw forbidden('Les comptes administrateurs ne sont pas modifiables depuis l’interface.');
  return user;
}

// --------------------------------- Stats ----------------------------------

router.get('/stats', (req, res) => {
  const users = db.get(`SELECT
      COUNT(*) AS total,
      SUM(role = 'buyer') AS buyers,
      SUM(role = 'seller') AS sellers,
      SUM(role = 'admin') AS admins,
      SUM(status = 'suspended') AS suspended,
      SUM(status = 'banned') AS banned,
      SUM(seller_status = 'pending') AS pending_sellers,
      (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports,
      SUM(created_at >= datetime('now', '-7 days')) AS new_7d
    FROM users WHERE status != 'deleted'`);
  const products = db.get(`SELECT
      SUM(status = 'active') AS active, SUM(status = 'hidden') AS hidden, SUM(status = 'blocked') AS blocked,
      SUM(status = 'active' AND stock = 0) AS out_of_stock
    FROM products WHERE status != 'removed'`);
  const orders = db.get(`SELECT
      COUNT(*) AS total,
      SUM(status = 'pending_payment') AS pending_payment,
      SUM(status = 'paid') AS paid,
      SUM(status = 'processing') AS processing,
      SUM(status = 'shipped') AS shipped,
      SUM(status = 'delivered') AS delivered,
      SUM(status = 'cancelled') AS cancelled,
      COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' THEN total END), 0) AS revenue,
      COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status != 'cancelled' AND paid_at >= datetime('now', '-30 days') THEN total END), 0) AS revenue_30d
    FROM orders`);
  res.json({
    ok: true,
    users, products, orders,
    recentOrders: orderService.adminList({ limit: 5 }).orders,
    topSearches: memoryRepo.getMostSearchedTerms(8),
    topViewed: memoryRepo.getMostViewedProducts(8)
  });
});

// ------------------------------ Utilisateurs ------------------------------

router.get('/users', (req, res) => {
  const { role, status, sellerStatus } = req.query;
  const filters = {
    q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '',
    role: ['buyer', 'seller', 'admin'].includes(role) ? role : undefined,
    status: ['active', 'suspended', 'banned'].includes(status) ? status : undefined,
    sellerStatus: ['none', 'pending', 'approved', 'rejected', 'revoked'].includes(sellerStatus) ? sellerStatus : undefined,
    ...page(req)
  };
  res.json({ ok: true, ...userRepo.search(filters) });
});

router.get('/users/:id', (req, res) => {
  const user = userRepo.getById(parseId(req.params.id));
  if (!user || user.status === 'deleted') throw notFound('Utilisateur introuvable.');
  const id = user.id;
  res.json({
    ok: true,
    user: userRepo.toPublic(user),
    activity: db.get(
      `SELECT
         (SELECT COUNT(*) FROM orders WHERE user_id = ?) AS orders,
         (SELECT COALESCE(SUM(total), 0) FROM orders WHERE user_id = ? AND payment_status = 'paid') AS spent,
         (SELECT COUNT(*) FROM favorites WHERE user_id = ?) AS favorites,
         (SELECT COUNT(*) FROM products WHERE seller_id = ? AND status != 'removed') AS products,
         (SELECT COUNT(*) FROM sessions WHERE user_id = ? AND expires_at > datetime('now')) AS active_sessions`,
      [id, id, id, id, id]
    ),
    orders: orderService.listForUser(id).slice(0, 20),
    products: user.role === 'seller' ? productRepo.listBySeller(id) : [],
    logs: listAdminLogs({ targetType: 'user', targetId: id, limit: 30 })
  });
});

router.patch('/users/:id/status', (req, res) => {
  const user = targetUser(req);
  const data = validate(req.body, {
    status: v.string({ oneOf: ['active', 'suspended', 'banned'] }),
    reason: v.string({ max: 300, optional: true }),
    days: v.int({ min: 1, max: 3650, optional: true })
  });
  if (data.status !== 'active' && !data.reason) throw badRequest('Indiquez le motif.', { reason: 'Motif requis.' });
  let until = null;
  if (data.status === 'suspended' && data.days) {
    until = db.get('SELECT datetime(\'now\', ?) AS t', [`+${data.days} days`]).t;
  }
  const updated = userRepo.setStatus(user.id, data.status, { reason: data.status === 'active' ? null : data.reason, until });
  if (data.status !== 'active') sessionRepo.destroyAllForUser(user.id); // deconnexion immediate
  if (data.status === 'banned') db.run("UPDATE products SET status = 'hidden' WHERE seller_id = ? AND status = 'active'", [user.id]);
  logAdmin(req, `user.${data.status}`, 'user', user.id, { username: user.username, reason: data.reason || null, until });
  res.json({ ok: true, user: userRepo.toPublic(updated) });
});

router.patch('/users/:id/seller', (req, res) => {
  const user = targetUser(req);
  const { action, reason } = validate(req.body, {
    action: v.string({ oneOf: ['approve', 'reject', 'revoke'] }),
    reason: v.string({ max: 300, optional: true })
  });
  let updated;
  if (action === 'approve') {
    if (!['pending', 'rejected', 'revoked'].includes(user.seller_status)) throw conflict('Aucune demande vendeur à approuver.');
    userRepo.setSellerStatus(user.id, 'approved');
    updated = userRepo.setAuthorizationRole(user.id, 'seller');
    notify(user.id, { type: 'seller', title: 'Votre espace vendeur est activé', body: 'Vous pouvez publier vos produits.', link: '#/seller' });
  } else if (action === 'reject') {
    if (user.seller_status !== 'pending') throw conflict('Aucune demande en attente.');
    updated = userRepo.setSellerStatus(user.id, 'rejected');
    notify(user.id, { type: 'seller', title: 'Demande vendeur refusée', body: reason || null });
  } else {
    if (user.role !== 'seller') throw conflict('Cet utilisateur n’est pas vendeur.');
    userRepo.setSellerStatus(user.id, 'revoked');
    updated = userRepo.setAuthorizationRole(user.id, 'buyer');
    db.run("UPDATE products SET status = 'hidden' WHERE seller_id = ? AND status = 'active'", [user.id]);
    notify(user.id, { type: 'seller', title: 'Droits vendeur retirés', body: reason || null });
  }
  logAdmin(req, `seller.${action}`, 'user', user.id, { username: user.username, reason: reason || null });
  res.json({ ok: true, user: userRepo.toPublic(updated) });
});

router.post('/users/:id/reset-link', (req, res) => {
  const user = targetUser(req);
  const token = sessionRepo.createPasswordReset(user.id, { createdBy: req.user.id, minutes: 24 * 60 });
  const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  logAdmin(req, 'user.reset_link', 'user', user.id, { username: user.username });
  // Le lien n'est renvoye qu'a l'administrateur, une seule fois ; il n'est pas journalise.
  res.json({ ok: true, resetUrl: `${base}/#/reset/${token}`, expiresInHours: 24 });
});

router.delete('/users/:id', (req, res) => {
  const user = targetUser(req);
  const { confirm } = validate(req.body, { confirm: v.string({ max: 60 }) });
  if (confirm.toLowerCase() !== String(user.username).toLowerCase()) {
    throw badRequest('Confirmation incorrecte : saisissez exactement le nom d’utilisateur.', { confirm: 'Ne correspond pas.' });
  }
  userRepo.anonymize(user.id);
  logAdmin(req, 'user.delete', 'user', user.id, { username: user.username });
  res.json({ ok: true, message: 'Compte supprimé (données personnelles effacées, commandes conservées anonymisées).' });
});

// -------------------------------- Produits --------------------------------

router.get('/products', (req, res) => {
  const { status } = req.query;
  const sellerId = req.query.sellerId === 'platform' ? 'platform' : (parseInt(req.query.sellerId, 10) || undefined);
  res.json({
    ok: true,
    ...productRepo.adminList({
      q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '',
      status: ['active', 'hidden', 'blocked', 'removed'].includes(status) ? status : undefined,
      sellerId, ...page(req)
    })
  });
});

const adminProductSchema = (partial) => {
  const opt = { optional: partial };
  return {
    title: v.string({ min: 3, max: 120, ...opt }),
    category: v.string({ max: 60, ...opt }),
    subcategory: v.string({ oneOf: ['ordinary', 'phone', 'computer', 'restricted'], optional: true }),
    brand: v.string({ max: 60, optional: true }),
    price: v.int({ min: 100, max: 100000000, ...opt }),
    old_price: v.int({ min: 100, max: 100000000, optional: true }),
    is_promo: v.bool({ optional: true }),
    stock: v.int({ min: 0, max: 100000, ...opt }),
    description: v.string({ max: 4000, optional: true }),
    image_url: v.url({ optional: true }),
    weight: v.number({ min: 0, max: 1000, optional: true }),
    length: v.number({ min: 0, max: 500, optional: true }),
    width: v.number({ min: 0, max: 500, optional: true }),
    height: v.number({ min: 0, max: 500, optional: true })
  };
};

function checkCategory(data) {
  if (data.category !== undefined && !productRepo.categoryExists(data.category)) {
    throw badRequest('Catégorie inconnue.', { category: 'Catégorie inconnue.' });
  }
}

router.post('/products', (req, res) => {
  const data = validate(req.body, adminProductSchema(false));
  checkCategory(data);
  const product = productRepo.create(data, null);
  logAdmin(req, 'product.create', 'product', product.id, { title: product.title });
  res.status(201).json({ ok: true, product });
});

router.patch('/products/:id', (req, res) => {
  const product = productRepo.getById(parseId(req.params.id));
  if (!product) throw notFound('Produit introuvable.');
  const data = validate(req.body, adminProductSchema(true));
  checkCategory(data);
  const updated = productRepo.update(product.id, data);
  notifyFavoriteWatchers(product, updated);
  logAdmin(req, 'product.update', 'product', product.id, { title: product.title, fields: Object.keys(data) });
  res.json({ ok: true, product: updated });
});

router.patch('/products/:id/status', (req, res) => {
  const product = productRepo.getById(parseId(req.params.id));
  if (!product) throw notFound('Produit introuvable.');
  const { status, reason } = validate(req.body, {
    status: v.string({ oneOf: ['active', 'hidden', 'blocked'] }),
    reason: v.string({ max: 300, optional: true })
  });
  const updated = productRepo.setStatus(product.id, status);
  if (product.seller_id && status === 'blocked') {
    notify(product.seller_id, { type: 'product', title: `Produit bloqué : ${product.title}`, body: reason || null, link: '#/seller' });
  }
  logAdmin(req, `product.${status}`, 'product', product.id, { title: product.title, reason: reason || null });
  res.json({ ok: true, product: updated });
});

router.delete('/products/:id', (req, res) => {
  const product = productRepo.getById(parseId(req.params.id));
  if (!product) throw notFound('Produit introuvable.');
  if (!req.body || req.body.confirm !== true) throw badRequest('Confirmation requise ({ "confirm": true }).');
  let mode;
  if (productRepo.isReferencedByOrders(product.id)) {
    productRepo.setStatus(product.id, 'removed');
    db.run('DELETE FROM cart_items WHERE product_id = ?', [product.id]);
    mode = 'removed';
  } else {
    productRepo.hardDelete(product.id);
    mode = 'deleted';
  }
  logAdmin(req, `product.${mode}`, 'product', product.id, { title: product.title });
  res.json({
    ok: true, mode,
    message: mode === 'deleted' ? 'Produit supprimé définitivement.' : 'Produit retiré du catalogue (conservé car présent dans des commandes).'
  });
});

// ------------------------------- Categories -------------------------------

router.get('/categories', (req, res) => {
  res.json({ ok: true, categories: productRepo.listCategories({ includeInactive: true }) });
});

router.post('/categories', (req, res) => {
  const data = validate(req.body, {
    slug: v.string({ min: 2, max: 40, pattern: /^[a-z0-9-]+$/, label: 'Minuscules, chiffres et tirets uniquement.' }),
    name: v.string({ min: 2, max: 60 }),
    position: v.int({ min: 0, max: 999, optional: true })
  });
  try {
    const r = db.run('INSERT INTO categories (slug, name, position) VALUES (?, ?, ?)', [data.slug, data.name, data.position ?? 50]);
    logAdmin(req, 'category.create', 'category', r.lastInsertRowid, data);
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw conflict('Cette catégorie existe déjà.');
    throw e;
  }
  res.status(201).json({ ok: true, categories: productRepo.listCategories({ includeInactive: true }) });
});

router.patch('/categories/:id', (req, res) => {
  const id = parseId(req.params.id);
  const cat = db.get('SELECT * FROM categories WHERE id = ?', [id]);
  if (!cat) throw notFound('Catégorie introuvable.');
  const data = validate(req.body, {
    name: v.string({ min: 2, max: 60, optional: true }),
    position: v.int({ min: 0, max: 999, optional: true }),
    active: v.bool({ optional: true })
  });
  db.run('UPDATE categories SET name = ?, position = ?, active = ? WHERE id = ?', [
    data.name ?? cat.name, data.position ?? cat.position, data.active === undefined ? cat.active : (data.active ? 1 : 0), id
  ]);
  logAdmin(req, 'category.update', 'category', id, data);
  res.json({ ok: true, categories: productRepo.listCategories({ includeInactive: true }) });
});

// ------------------------------- Commandes --------------------------------

router.get('/orders', (req, res) => {
  const status = Object.keys(orderService.STATUS_LABELS).includes(req.query.status) ? req.query.status : undefined;
  res.json({ ok: true, ...orderService.adminList({ status, q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '', ...page(req) }) });
});

router.get('/orders/:id', (req, res) => {
  const order = orderService.getOrder(parseId(req.params.id));
  if (!order) throw notFound('Commande introuvable.');
  order.payments = db.all('SELECT id, provider, provider_ref, amount, status, created_at, updated_at FROM payments WHERE order_id = ?', [order.id]);
  order.customer = order.user_id ? userRepo.toPublic(userRepo.getById(order.user_id)) : null;
  res.json({ ok: true, order });
});

router.patch('/orders/:id/status', (req, res) => {
  const id = parseId(req.params.id);
  const { status, note } = validate(req.body, {
    status: v.string({ oneOf: ['processing', 'shipped', 'delivered', 'cancelled'] }),
    note: v.string({ max: 300, optional: true })
  });
  const order = orderService.changeStatus(id, status, { by: req.user.id, source: 'admin', note: note || null });
  logAdmin(req, `order.${status}`, 'order', id, { reference: order.reference, note: note || null });
  res.json({ ok: true, order });
});

router.post('/orders/:id/confirm-payment', (req, res) => {
  const id = parseId(req.params.id);
  const { reference, note } = validate(req.body, {
    reference: v.string({ max: 100, optional: true }),
    note: v.string({ max: 300, optional: true })
  });
  const order = orderService.getOrder(id);
  if (!order) throw notFound('Commande introuvable.');
  const { order: updated, alreadyPaid } = orderService.markPaid(id, {
    provider: 'wave_manual', providerRef: reference ? `manual:${reference}` : null, amount: order.total,
    by: req.user.id, source: 'admin', note: note || 'Paiement Wave vérifié manuellement par un administrateur'
  });
  logAdmin(req, 'order.confirm_payment', 'order', id, { reference: order.reference, waveReference: reference || null });
  res.json({ ok: true, order: updated, alreadyPaid });
});

router.get('/payments', (req, res) => {
  const { limit, offset } = page(req);
  res.json({
    ok: true,
    payments: db.all(
      `SELECT p.id, p.order_id, o.reference, p.provider, p.provider_ref, p.amount, p.status, p.last_event,
              p.created_at, p.updated_at, u.username AS confirmed_by_username
       FROM payments p JOIN orders o ON o.id = p.order_id LEFT JOIN users u ON u.id = p.confirmed_by
       ORDER BY p.id DESC LIMIT ? OFFSET ?`,
      [limit, offset]
    )
  });
});

// ------------------------------ Signalements ------------------------------

router.get('/reports', (req, res) => {
  const status = ['open', 'resolved'].includes(req.query.status) ? req.query.status : undefined;
  res.json({
    ok: true,
    reports: db.all(
      `SELECT r.*, u.username FROM reports r LEFT JOIN users u ON u.id = r.user_id
       ${status ? 'WHERE r.status = ?' : ''} ORDER BY r.id DESC LIMIT 200`,
      status ? [status] : []
    )
  });
});

router.patch('/reports/:id', (req, res) => {
  const id = parseId(req.params.id);
  const { status, note } = validate(req.body, {
    status: v.string({ oneOf: ['open', 'resolved'] }),
    note: v.string({ max: 500, optional: true })
  });
  const r = db.get('SELECT * FROM reports WHERE id = ?', [id]);
  if (!r) throw notFound('Signalement introuvable.');
  db.run("UPDATE reports SET status = ?, admin_note = ?, resolved_at = CASE WHEN ? = 'resolved' THEN datetime('now') ELSE NULL END WHERE id = ?",
    [status, note || r.admin_note, status, id]);
  if (status === 'resolved' && r.user_id) notify(r.user_id, { type: 'support', title: 'Votre signalement a été traité', body: note || null });
  logAdmin(req, `report.${status}`, 'report', id, { note: note || null });
  res.json({ ok: true });
});

router.get('/logs', (req, res) => {
  res.json({ ok: true, logs: listAdminLogs(page(req)) });
});

module.exports = router;
