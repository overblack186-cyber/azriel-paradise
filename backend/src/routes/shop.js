// Parcours acheteur : favoris, panier, commandes. Chaque operation porte sur
// l'utilisateur de la SESSION : impossible d'agir sur les donnees d'un autre compte.
import { Hono } from 'hono';
import { v, validate, parseId, PHONE_RE } from '../lib/validate.js';
import { badRequest, notFound, forbidden, conflict, readJson } from '../lib/http.js';
import { requireAuth, rateLimit } from '../middleware.js';
import { publicProduct, productById, favoriteIds } from '../repos.js';
import { listModes } from '../services/shipping.js';
import * as orders from '../services/orders.js';

const MAX_QTY = 99;

// ---------------------------------------------------------------- Favoris
export const favorites = new Hono();
favorites.use('*', requireAuth);

favorites.get('/', async (c) => {
  const db = c.get('db');
  const products = [];
  for (const id of await favoriteIds(db, c.get('user').id)) {
    const p = await productById(db, id);
    if (p) products.push({ ...p, available: p.status === 'active' });
  }
  return c.json({ ok: true, products, ids: products.map(p => p.id) });
});

favorites.post('/', async (c) => {
  const db = c.get('db');
  const { productId } = validate(await readJson(c), { productId: v.int({ min: 1, max: 2147483647 }) });
  if (!(await publicProduct(db, productId))) throw notFound('Produit introuvable.');
  await db.query('insert into favorites (user_id, product_id) values ($1, $2) on conflict do nothing', [c.get('user').id, productId]);
  return c.json({ ok: true, ids: await favoriteIds(db, c.get('user').id) }, 201);
});

favorites.delete('/:productId', async (c) => {
  const db = c.get('db');
  await db.query('delete from favorites where user_id = $1 and product_id = $2', [c.get('user').id, parseId(c.req.param('productId'))]);
  return c.json({ ok: true, ids: await favoriteIds(db, c.get('user').id) });
});

favorites.delete('/', async (c) => {
  await c.get('db').query('delete from favorites where user_id = $1', [c.get('user').id]);
  return c.json({ ok: true, ids: [] });
});

// ----------------------------------------------------------------- Panier
export const cart = new Hono();
cart.use('*', requireAuth);

async function cartPayload(db, userId, deliveryMode) {
  const items = (await orders.cartLines(db, userId)).map(l => ({
    productId: l.product_id, title: l.title, price: l.price, oldPrice: l.old_price, imageUrl: l.image_url,
    quantity: l.quantity, stock: l.stock, available: l.status === 'active' && l.stock >= l.quantity, lineTotal: l.price * l.quantity
  }));
  return { ok: true, items, count: items.reduce((s, i) => s + i.quantity, 0), quote: await orders.quote(db, userId, deliveryMode) };
}

async function ensureBuyable(db, productId, user) {
  const p = await publicProduct(db, productId);
  if (!p) throw notFound('Produit introuvable ou indisponible.');
  if (p.seller_id && p.seller_id === user.id) throw forbidden('Vous ne pouvez pas acheter votre propre produit.');
  return p;
}

const addQty = (db, uid, pid, qty) => db.query(
  `insert into cart_items (user_id, product_id, quantity) values ($1, $2, $3)
   on conflict (user_id, product_id) do update set quantity = least(${MAX_QTY}, cart_items.quantity + excluded.quantity)`,
  [uid, pid, Math.min(MAX_QTY, qty)]
);

cart.get('/', async (c) => {
  const mode = c.req.query('deliveryMode');
  return c.json(await cartPayload(c.get('db'), c.get('user').id, typeof mode === 'string' && mode ? mode : undefined));
});

cart.post('/items', async (c) => {
  const db = c.get('db');
  const { productId, quantity } = validate(await readJson(c), {
    productId: v.int({ min: 1, max: 2147483647 }), quantity: v.int({ min: 1, max: MAX_QTY, optional: true })
  });
  const p = await ensureBuyable(db, productId, c.get('user'));
  if (p.stock < 1) throw conflict('Ce produit est en rupture de stock.', 'OUT_OF_STOCK');
  await addQty(db, c.get('user').id, productId, quantity || 1);
  return c.json(await cartPayload(db, c.get('user').id), 201);
});

cart.put('/items/:productId', async (c) => {
  const db = c.get('db');
  const productId = parseId(c.req.param('productId'));
  const { quantity } = validate(await readJson(c), { quantity: v.int({ min: 1, max: MAX_QTY }) });
  await ensureBuyable(db, productId, c.get('user'));
  await db.query(
    `insert into cart_items (user_id, product_id, quantity) values ($1, $2, $3)
     on conflict (user_id, product_id) do update set quantity = excluded.quantity`, [c.get('user').id, productId, quantity]
  );
  return c.json(await cartPayload(db, c.get('user').id));
});

cart.delete('/items/:productId', async (c) => {
  const db = c.get('db');
  await db.query('delete from cart_items where user_id = $1 and product_id = $2', [c.get('user').id, parseId(c.req.param('productId'))]);
  return c.json(await cartPayload(db, c.get('user').id));
});

cart.delete('/', async (c) => {
  await c.get('db').query('delete from cart_items where user_id = $1', [c.get('user').id]);
  return c.json(await cartPayload(c.get('db'), c.get('user').id));
});

/** Fusion du panier visiteur (navigateur) dans le panier du compte, a la connexion. */
cart.post('/merge', async (c) => {
  const db = c.get('db');
  const body = await readJson(c);
  if (!Array.isArray(body.items)) throw badRequest('items doit être une liste.');
  let merged = 0;
  for (const raw of body.items.slice(0, 50)) {
    const productId = Number(raw && raw.productId);
    const quantity = Number(raw && raw.quantity);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1) continue;
    const p = await publicProduct(db, productId);
    if (!p || p.stock < 1 || p.seller_id === c.get('user').id) continue;
    await addQty(db, c.get('user').id, productId, quantity);
    merged += 1;
  }
  return c.json({ ...(await cartPayload(db, c.get('user').id)), merged });
});

// --------------------------------------------------------------- Commandes
export const ordersRoute = new Hono();

ordersRoute.get('/shipping-modes', (c) => c.json({ ok: true, modes: listModes() }));

ordersRoute.use('*', requireAuth);

ordersRoute.post('/', rateLimit({ windowMs: 600_000, max: 20, key: (c) => `u${c.get('user').id}` }), async (c) => {
  const data = validate(await readJson(c), {
    deliveryMode: v.string({ oneOf: listModes().map(m => m.id) }),
    customerName: v.string({ min: 2, max: 100 }),
    customerPhone: v.string({ pattern: PHONE_RE, max: 20, label: 'Numéro invalide (8 à 20 chiffres).' }),
    deliveryAddress: v.string({ max: 300, optional: true }),
    notes: v.string({ max: 500, optional: true })
  });
  const key = c.req.header('Idempotency-Key');
  const idempotencyKey = key && /^[A-Za-z0-9_-]{8,80}$/.test(key) ? key : null;
  const { order, duplicate } = await orders.createFromCart(c.get('db'), c.get('user'), { ...data, idempotencyKey });
  return c.json({ ok: true, order, duplicate }, duplicate ? 200 : 201);
});

ordersRoute.get('/', async (c) => c.json({ ok: true, orders: await orders.listForUser(c.get('db'), c.get('user').id) }));

async function ownOrder(c) {
  const order = await orders.getOrder(c.get('db'), parseId(c.req.param('id')));
  // 404 (et non 403) pour ne pas confirmer l'existence de la commande d'un autre.
  if (!order || order.user_id !== c.get('user').id) throw notFound('Commande introuvable.');
  return order;
}

ordersRoute.get('/:id', async (c) => c.json({ ok: true, order: await ownOrder(c) }));

ordersRoute.post('/:id/cancel', async (c) => {
  const order = await ownOrder(c);
  if (order.status !== 'pending_payment') throw conflict('Seule une commande en attente de paiement peut être annulée. Contactez le support.');
  const updated = await orders.changeStatus(c.get('db'), order.id, 'cancelled', { by: c.get('user').id, source: 'buyer', note: 'Annulée par le client' });
  return c.json({ ok: true, order: updated });
});
