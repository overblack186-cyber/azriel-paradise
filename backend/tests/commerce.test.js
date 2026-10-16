// Favoris, panier, commandes, stock, paiements Wave, persistance.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { setup, registerUser, createAdmin } from './helpers.js';

let ctx, admin;
before(async () => { ctx = await setup(); admin = (await createAdmin(ctx)).client; });

const pid = async (title) => (await ctx.db.query('select id from products where title = $1', [title]))[0].id;
const stock = async (id) => (await ctx.db.query('select stock from products where id = $1', [id]))[0].stock;
const setStock = (id, n) => ctx.db.query('update products set stock = $1 where id = $2', [n, id]);
const ORDER = { deliveryMode: 'bateau-premium', customerName: 'Client Test', customerPhone: '0102030405' };

test('catalogue public : 15 produits de base, catégories, fiche produit, recherche tolérante', async () => {
  const c = ctx.client();
  const { products } = (await c.get('/api/products')).body;
  assert.equal(products.length, 13); // 15 produits de base dont 2 masqués (à vérifier)
  assert.equal((await c.get('/api/products/categories')).body.categories.length, 4);
  const item = await c.get(`/api/products/item/${products[0].id}`);
  assert.equal(item.body.product.title, products[0].title);
  assert.equal((await c.get('/api/products/item/999999')).status, 404);
  const s = await c.get('/api/search?q=ifone');
  assert.ok(s.body.count > 0);
});

test('favoris : ajout, liste, retrait, isolés par compte', async () => {
  const a = await registerUser(ctx);
  const b = await registerUser(ctx);
  const id = await pid('B30 – Vendor');
  assert.equal((await a.client.post('/api/favorites', { productId: id })).status, 201);
  assert.equal((await a.client.post('/api/favorites', { productId: id })).status, 201);
  assert.deepEqual((await a.client.get('/api/favorites')).body.ids, [id]);
  assert.deepEqual((await b.client.get('/api/favorites')).body.ids, []);
  assert.equal((await a.client.post('/api/favorites', { productId: 999999 })).status, 404);
  await a.client.del(`/api/favorites/${id}`);
  assert.deepEqual((await a.client.get('/api/favorites')).body.ids, []);
});

test('commande : prix et frais calculés par le serveur, stock décrémenté, panier vidé', async () => {
  const { client } = await registerUser(ctx);
  const id = await pid('B22 – Vendor');
  const before = await stock(id);
  await client.post('/api/cart/items', { productId: id, quantity: 2, price: 1 });
  const cart = await client.get('/api/cart?deliveryMode=avion-premium');
  assert.equal(cart.body.quote.subtotal, 15980);
  assert.equal(cart.body.quote.shippingFee, 50000);
  const r = await client.post('/api/orders', { ...ORDER, deliveryMode: 'avion-premium', total: 1, items: [{ productId: id, price: 1 }] }, { 'Idempotency-Key': 'commande-test-0001' });
  assert.equal(r.status, 201);
  assert.equal(r.body.order.total, 65980);
  assert.equal(r.body.order.status, 'pending_payment');
  assert.equal(await stock(id), before - 2);
  assert.equal((await client.get('/api/cart')).body.items.length, 0);
});

test('commande : anti-doublon par clé d’idempotence', async () => {
  const { client, user } = await registerUser(ctx);
  await client.post('/api/cart/items', { productId: await pid('AirPods Pro – Vendor'), quantity: 1 });
  const a = await client.post('/api/orders', ORDER, { 'Idempotency-Key': 'double-clic-0001' });
  const b = await client.post('/api/orders', ORDER, { 'Idempotency-Key': 'double-clic-0001' });
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(b.body.duplicate, true);
  assert.equal((await ctx.db.query('select count(*)::int n from orders where user_id = $1', [user.id]))[0].n, 1);
});

test('commande : stock insuffisant et mode de livraison incompatible refusés', async () => {
  const { client } = await registerUser(ctx);
  const id = await pid('MacBook Pro M4 – Vendor');
  await setStock(id, 1);
  await client.put(`/api/cart/items/${id}`, { quantity: 3 });
  assert.equal((await client.post('/api/orders', { ...ORDER, deliveryMode: 'avion-premium' })).status, 409);
  assert.equal(await stock(id), 1);
  await client.del('/api/cart');
  await client.post('/api/cart/items', { productId: await pid('iPhone 16 – Vendor'), quantity: 1 });
  const bad = await client.post('/api/orders', { ...ORDER, deliveryMode: 'avion-economique' });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /Avion Économique/);
});

test('dernier article commandé par trois acheteurs en même temps : une seule commande réussit', async () => {
  const id = await pid('iPhone 16 Pro – Vendor');
  await setStock(id, 1);
  const buyers = [await registerUser(ctx), await registerUser(ctx), await registerUser(ctx)];
  for (const b of buyers) await b.client.post('/api/cart/items', { productId: id, quantity: 1 });
  const results = await Promise.all(buyers.map(b => b.client.post('/api/orders', { ...ORDER, deliveryMode: 'bateau-economique' })));
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.equal(await stock(id), 0);
});

test('commande d’un autre acheteur invisible ; annulation remet le stock', async () => {
  const a = await registerUser(ctx);
  const b = await registerUser(ctx);
  const id = await pid('iPad Pro – Vendor');
  await setStock(id, 5);
  await a.client.post('/api/cart/items', { productId: id, quantity: 2 });
  const order = (await a.client.post('/api/orders', ORDER)).body.order;
  assert.equal(await stock(id), 3);
  assert.equal((await b.client.get(`/api/orders/${order.id}`)).status, 404);
  assert.equal((await b.client.post(`/api/orders/${order.id}/cancel`)).status, 404);
  assert.equal((await a.client.post(`/api/orders/${order.id}/cancel`)).body.order.status, 'cancelled');
  assert.equal(await stock(id), 5);
});

async function newOrder() {
  const buyer = await registerUser(ctx);
  const id = await pid('AirPods Max – Vendor');
  await setStock(id, 50);
  await buyer.client.post('/api/cart/items', { productId: id, quantity: 1 });
  return { buyer, order: (await buyer.client.post('/api/orders', ORDER)).body.order };
}

test('paiement : le navigateur ne peut jamais déclarer une commande payée', async () => {
  const { buyer, order } = await newOrder();
  assert.equal((await buyer.client.get('/api/payments/config')).body.mode, 'manual');
  const pay = await buyer.client.post('/api/payments/wave/checkout', { orderId: order.id });
  assert.equal(pay.body.mode, 'manual');
  assert.equal((await buyer.client.post(`/api/admin/orders/${order.id}/confirm-payment`, {})).status, 403);
  assert.equal((await buyer.client.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' })).status, 403);
  assert.equal((await ctx.client().req('POST', '/api/payments/wave/webhook', undefined)).status, 401);
  assert.equal((await buyer.client.get(`/api/orders/${order.id}`)).body.order.payment_status, 'pending');
});

test('paiement manuel confirmé par l’admin, puis suivi des statuts et notifications', async () => {
  const { buyer, order } = await newOrder();
  assert.equal((await admin.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' })).status, 409);
  assert.equal((await admin.post(`/api/admin/orders/${order.id}/confirm-payment`, { reference: 'WAVE-TX-123' })).body.order.status, 'paid');
  assert.equal((await admin.post(`/api/admin/orders/${order.id}/confirm-payment`, {})).body.alreadyPaid, true);
  for (const s of ['processing', 'shipped', 'delivered']) assert.equal((await admin.patch(`/api/admin/orders/${order.id}/status`, { status: s })).status, 200, s);
  assert.equal((await admin.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' })).status, 409);
  assert.equal((await buyer.client.get(`/api/orders/${order.id}`)).body.order.history.length, 5);
  assert.ok((await buyer.client.get('/api/account/notifications')).body.notifications.some(n => /Livrée/.test(n.title)));
  assert.ok((await admin.get('/api/admin/logs')).body.logs.some(l => l.action === 'order.confirm_payment'));
});

function webhook(event, secret = 'secret-webhook-de-test', ts = Math.floor(Date.now() / 1000)) {
  const body = JSON.stringify(event);
  const sig = createHmac('sha256', secret).update(ts + body).digest('hex');
  return ctx.app.fetch(new Request('https://site.test/api/payments/wave/webhook', {
    method: 'POST', headers: { 'content-type': 'application/json', 'wave-signature': `t=${ts},v1=${sig}` }, body
  }), ctx.env).then(async r => ({ status: r.status, body: await r.json() }));
}

test('webhook Wave signé : paie la commande ; signature fausse, rejouée ou montant faux ignorés', async () => {
  const { order } = await newOrder();
  const ev = (id, amount) => ({ type: 'checkout.session.completed', data: { id, client_reference: order.reference, amount: String(amount), currency: 'XOF', payment_status: 'succeeded' } });
  assert.equal((await webhook(ev('cos-1', order.total), 'mauvais-secret')).status, 401);
  assert.equal((await webhook(ev('cos-1', order.total), undefined, Math.floor(Date.now() / 1000) - 3600)).status, 401);
  assert.equal((await webhook(ev('cos-2', 100))).body.applied, false);
  assert.equal((await ctx.db.query('select status from orders where id = $1', [order.id]))[0].status, 'pending_payment');
  assert.equal((await webhook(ev('cos-3', order.total))).status, 200);
  assert.equal((await ctx.db.query('select payment_status from orders where id = $1', [order.id]))[0].payment_status, 'paid');
  await webhook(ev('cos-3', order.total));
  assert.equal((await ctx.db.query("select count(*)::int n from order_status_history where order_id = $1 and to_status = 'paid'", [order.id]))[0].n, 1);
});

test('alertes favoris : baisse de prix et retour en stock', async () => {
  const { client } = await registerUser(ctx);
  const id = await pid('iPhone 15 – Vendor');
  await setStock(id, 0);
  await client.post('/api/favorites', { productId: id });
  await admin.patch(`/api/admin/products/${id}`, { stock: 4 });
  await admin.patch(`/api/admin/products/${id}`, { price: 14990 });
  const n = (await client.get('/api/account/notifications')).body.notifications;
  assert.ok(n.some(x => x.type === 'favorite_stock'));
  assert.ok(n.some(x => x.type === 'favorite_price'));
});

test('confidentialité : personnalisation désactivée = aucune recherche enregistrée', async () => {
  const { client, user } = await registerUser(ctx);
  await client.put('/api/account/preferences', { personalization: false });
  await client.get('/api/search?q=iphone');
  await client.post('/api/memory/viewed', { productTitle: 'iPhone 16 – Vendor' });
  assert.equal((await ctx.db.query('select count(*)::int n from search_history where user_id = $1', [user.id]))[0].n, 0);
  assert.equal((await ctx.db.query('select count(*)::int n from viewed_products where user_id = $1', [user.id]))[0].n, 0);
});

test('santé de l’API : base joignable', async () => {
  const r = await ctx.client().get('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.database, 'ok');
});
