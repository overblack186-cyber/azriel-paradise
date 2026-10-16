/**
 * routes/shop.js
 * ----------------------------------------------------------------------------
 * Parcours d'achat de l'acheteur connecte. Chaque operation porte sur les
 * donnees de l'utilisateur de la SESSION : impossible de lire ou modifier le
 * panier, les favoris ou les commandes d'un autre compte.
 *
 * Favoris
 *   GET    /api/favorites                 -> produits favoris
 *   POST   /api/favorites       { productId }
 *   DELETE /api/favorites/:productId
 *   DELETE /api/favorites                 -> tout retirer
 * Panier
 *   GET    /api/cart?deliveryMode=...     -> lignes + devis calcule cote serveur
 *   PUT    /api/cart/items/:productId { quantity }
 *   POST   /api/cart/items  { productId, quantity }   (ajoute a la quantite existante)
 *   DELETE /api/cart/items/:productId
 *   DELETE /api/cart
 *   POST   /api/cart/merge  { items: [{ productId, quantity }] }  (panier invite -> compte)
 * Commandes
 *   GET    /api/orders/shipping-modes
 *   POST   /api/orders   { deliveryMode, customerName, customerPhone, deliveryAddress?, notes? }
 *                        en-tete Idempotency-Key recommande (anti-doublon)
 *   GET    /api/orders
 *   GET    /api/orders/:id
 *   POST   /api/orders/:id/cancel   (seulement si en attente de paiement)
 * ----------------------------------------------------------------------------
 */

const express = require('express');

const favoriteRepo = require('../db/repositories/favoriteRepository');
const cartRepo = require('../db/repositories/cartRepository');
const productRepo = require('../db/repositories/productRepository');
const orderService = require('../services/orderService');
const { listModes } = require('../services/shipping');
const { requireAuth } = require('../middleware/auth');
const { rateLimit } = require('../middleware/protection');
const { v, validate, parseId, PHONE_RE } = require('../lib/validate');
const { badRequest, notFound, forbidden, conflict } = require('../lib/http');

// ------------------------------- Favoris ----------------------------------
const favorites = express.Router();
favorites.use(requireAuth);

favorites.get('/', (req, res) => {
  const products = favoriteRepo.list(req.user.id)
    .map(f => f.product_id && productRepo.getById(f.product_id))
    .filter(Boolean)
    .map(p => ({ ...p, available: p.status === 'active' }));
  res.json({ ok: true, products, ids: products.map(p => p.id) });
});

favorites.post('/', (req, res) => {
  const { productId } = validate(req.body, { productId: v.int({ min: 1 }) });
  const product = productRepo.getPublicById(productId);
  if (!product) throw notFound('Produit introuvable.');
  favoriteRepo.add(req.user.id, productId);
  res.status(201).json({ ok: true, ids: favoriteRepo.ids(req.user.id) });
});

favorites.delete('/:productId', (req, res) => {
  favoriteRepo.remove(req.user.id, parseId(req.params.productId));
  res.json({ ok: true, ids: favoriteRepo.ids(req.user.id) });
});

favorites.delete('/', (req, res) => {
  favoriteRepo.clear(req.user.id);
  res.json({ ok: true, ids: [] });
});

// -------------------------------- Panier ----------------------------------
const cart = express.Router();
cart.use(requireAuth);

function cartPayload(userId, deliveryMode) {
  const items = cartRepo.list(userId).map(l => ({
    productId: l.product_id,
    title: l.title,
    price: l.price,
    oldPrice: l.old_price,
    imageUrl: l.image_url,
    quantity: l.quantity,
    stock: l.stock,
    available: l.status === 'active' && l.stock >= l.quantity,
    lineTotal: l.price * l.quantity
  }));
  return { ok: true, items, count: items.reduce((s, i) => s + i.quantity, 0), quote: orderService.quote(userId, deliveryMode) };
}

function ensureBuyable(productId, user) {
  const product = productRepo.getPublicById(productId);
  if (!product) throw notFound('Produit introuvable ou indisponible.');
  if (product.seller_id && product.seller_id === user.id) throw forbidden('Vous ne pouvez pas acheter votre propre produit.');
  return product;
}

cart.get('/', (req, res) => {
  const mode = typeof req.query.deliveryMode === 'string' ? req.query.deliveryMode : undefined;
  res.json(cartPayload(req.user.id, mode));
});

cart.post('/items', (req, res) => {
  const { productId, quantity } = validate(req.body, {
    productId: v.int({ min: 1 }),
    quantity: v.int({ min: 1, max: cartRepo.MAX_QTY, optional: true })
  });
  const product = ensureBuyable(productId, req.user);
  if (product.stock < 1) throw conflict('Ce produit est en rupture de stock.', 'OUT_OF_STOCK');
  cartRepo.addQuantity(req.user.id, productId, quantity || 1);
  res.status(201).json(cartPayload(req.user.id));
});

cart.put('/items/:productId', (req, res) => {
  const productId = parseId(req.params.productId);
  const { quantity } = validate(req.body, { quantity: v.int({ min: 1, max: cartRepo.MAX_QTY }) });
  ensureBuyable(productId, req.user);
  cartRepo.setQuantity(req.user.id, productId, quantity);
  res.json(cartPayload(req.user.id));
});

cart.delete('/items/:productId', (req, res) => {
  cartRepo.remove(req.user.id, parseId(req.params.productId));
  res.json(cartPayload(req.user.id));
});

cart.delete('/', (req, res) => {
  cartRepo.clear(req.user.id);
  res.json(cartPayload(req.user.id));
});

cart.post('/merge', (req, res) => {
  const items = Array.isArray(req.body && req.body.items) ? req.body.items.slice(0, 50) : null;
  if (!items) throw badRequest('items doit être une liste.');
  let merged = 0;
  for (const raw of items) {
    const productId = Number(raw && raw.productId);
    const quantity = Number(raw && raw.quantity);
    if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1) continue;
    const product = productRepo.getPublicById(productId);
    if (!product || product.stock < 1 || product.seller_id === req.user.id) continue;
    cartRepo.addQuantity(req.user.id, productId, Math.min(quantity, cartRepo.MAX_QTY));
    merged += 1;
  }
  res.json({ ...cartPayload(req.user.id), merged });
});

// ------------------------------- Commandes --------------------------------
const orders = express.Router();

orders.get('/shipping-modes', (req, res) => res.json({ ok: true, modes: listModes() }));

orders.use(requireAuth);

const orderLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 20, key: (req) => `u${req.user.id}` });

orders.post('/', orderLimiter, (req, res) => {
  const data = validate(req.body, {
    deliveryMode: v.string({ oneOf: listModes().map(m => m.id) }),
    customerName: v.string({ min: 2, max: 100 }),
    customerPhone: v.string({ pattern: PHONE_RE, max: 20, label: 'Numéro invalide (8 à 20 chiffres).' }),
    deliveryAddress: v.string({ max: 300, optional: true }),
    notes: v.string({ max: 500, optional: true })
  });
  const key = req.get('Idempotency-Key');
  const idempotencyKey = key && /^[A-Za-z0-9_-]{8,80}$/.test(key) ? key : null;
  const { order, duplicate } = orderService.createFromCart(req.user, { ...data, idempotencyKey });
  res.status(duplicate ? 200 : 201).json({ ok: true, order, duplicate });
});

orders.get('/', (req, res) => {
  res.json({ ok: true, orders: orderService.listForUser(req.user.id) });
});

function ownOrder(req) {
  const order = orderService.getOrder(parseId(req.params.id));
  // 404 (et non 403) pour ne pas confirmer l'existence de la commande d'un autre.
  if (!order || order.user_id !== req.user.id) throw notFound('Commande introuvable.');
  return order;
}

orders.get('/:id', (req, res) => {
  res.json({ ok: true, order: ownOrder(req) });
});

orders.post('/:id/cancel', (req, res) => {
  const order = ownOrder(req);
  if (order.status !== 'pending_payment') {
    throw conflict('Seule une commande en attente de paiement peut être annulée. Contactez le support.');
  }
  const updated = orderService.changeStatus(order.id, 'cancelled', { by: req.user.id, source: 'buyer', note: 'Annulée par le client' });
  res.json({ ok: true, order: updated });
});

module.exports = { favorites, cart, orders, ownOrderOf: ownOrder };
