/**
 * Favoris, panier, commandes, stock, paiements Wave.
 */
const crypto = require('crypto');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setupEnv, startServer, Client, registerUser, createAdmin } = require('./helpers');

setupEnv({ WAVE_WEBHOOK_SECRET: 'secret-webhook-de-test' });
let srv, db, admin;
before(async () => {
  srv = await startServer();
  db = require('../db/database');
  admin = (await createAdmin(srv.base)).client;
});
after(async () => { await srv.close(); db.close(); });

const productId = (title) => db.get('SELECT id FROM products WHERE title = ?', [title]).id;
const stockOf = (id) => db.get('SELECT stock FROM products WHERE id = ?', [id]).stock;

test('favoris : ajout, liste, retrait, isoles par compte', async () => {
  const a = await registerUser(srv.base);
  const b = await registerUser(srv.base);
  const id = productId('B30 – Vendor');
  assert.equal((await a.client.post('/api/favorites', { productId: id })).status, 201);
  assert.equal((await a.client.post('/api/favorites', { productId: id })).status, 201); // idempotent
  const list = await a.client.get('/api/favorites');
  assert.deepEqual(list.body.ids, [id]);
  assert.equal(list.body.products[0].title, 'B30 – Vendor');
  assert.deepEqual((await b.client.get('/api/favorites')).body.ids, []);
  assert.equal((await a.client.post('/api/favorites', { productId: 999999 })).status, 404);
  await a.client.del(`/api/favorites/${id}`);
  assert.deepEqual((await a.client.get('/api/favorites')).body.ids, []);
});

test('commande : prix et frais calcules par le serveur, stock decremente', async () => {
  const { client } = await registerUser(srv.base);
  const id = productId('B22 – Vendor');
  const before = stockOf(id);
  await client.post('/api/cart/items', { productId: id, quantity: 2, price: 1 });
  const cart = await client.get('/api/cart?deliveryMode=avion-premium');
  assert.equal(cart.body.quote.subtotal, 2 * 7990);
  assert.equal(cart.body.quote.shippingFee, 2 * 25000 * 1);
  const r = await client.post('/api/orders', {
    deliveryMode: 'avion-premium', customerName: 'Fatou K', customerPhone: '+2250102030405',
    total: 1, subtotal: 1, items: [{ productId: id, price: 1 }]
  }, { 'Idempotency-Key': 'commande-test-0001' });
  assert.equal(r.status, 201);
  assert.equal(r.body.order.subtotal, 15980);
  assert.equal(r.body.order.shipping_fee, 50000);
  assert.equal(r.body.order.total, 65980);
  assert.equal(r.body.order.status, 'pending_payment');
  assert.equal(stockOf(id), before - 2);
  assert.equal((await client.get('/api/cart')).body.items.length, 0);
});

test('commande : anti-doublon par cle d’idempotence', async () => {
  const { client } = await registerUser(srv.base);
  const id = productId('AirPods Pro – Vendor');
  await client.post('/api/cart/items', { productId: id, quantity: 1 });
  const body = { deliveryMode: 'bateau-premium', customerName: 'Client A', customerPhone: '0102030405' };
  const first = await client.post('/api/orders', body, { 'Idempotency-Key': 'double-clic-0001' });
  const second = await client.post('/api/orders', body, { 'Idempotency-Key': 'double-clic-0001' });
  assert.equal(first.status, 201);
  assert.equal(second.status, 200);
  assert.equal(second.body.duplicate, true);
  assert.equal(second.body.order.id, first.body.order.id);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM orders WHERE user_id = ?', [first.body.order.user_id]).n, 1);
});

test('commande : stock insuffisant et mode incompatible refuses', async () => {
  const { client } = await registerUser(srv.base);
  const id = productId('Rolex – Vendor');
  db.run('UPDATE products SET stock = 1 WHERE id = ?', [id]);
  await client.put(`/api/cart/items/${id}`, { quantity: 3 });
  const r = await client.post('/api/orders', { deliveryMode: 'avion-premium', customerName: 'Client B', customerPhone: '0102030405' });
  assert.equal(r.status, 409);
  assert.equal(stockOf(id), 1);

  await client.del('/api/cart');
  await client.post('/api/cart/items', { productId: productId('iPhone 16 – Vendor'), quantity: 1 });
  const bad = await client.post('/api/orders', { deliveryMode: 'avion-economique', customerName: 'Client B', customerPhone: '0102030405' });
  assert.equal(bad.status, 400);
  assert.match(bad.body.error, /Avion Économique/);
});

test('commandes simultanees du dernier article : une seule reussit', async () => {
  const id = productId('Bracelet LV – Vendor');
  db.run('UPDATE products SET stock = 1 WHERE id = ?', [id]);
  const buyers = await Promise.all([registerUser(srv.base), registerUser(srv.base), registerUser(srv.base)]);
  for (const b of buyers) await b.client.post('/api/cart/items', { productId: id, quantity: 1 });
  const results = await Promise.all(buyers.map(b => b.client.post('/api/orders', {
    deliveryMode: 'bateau-economique', customerName: 'Client C', customerPhone: '0102030405'
  })));
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.equal(stockOf(id), 0);
});

test('commande d’un autre acheteur invisible ; annulation remet le stock', async () => {
  const a = await registerUser(srv.base);
  const b = await registerUser(srv.base);
  const id = productId('iPad Pro – Vendor');
  db.run('UPDATE products SET stock = 5 WHERE id = ?', [id]);
  await a.client.post('/api/cart/items', { productId: id, quantity: 2 });
  const order = (await a.client.post('/api/orders', { deliveryMode: 'bateau-premium', customerName: 'Client A', customerPhone: '0102030405' })).body.order;
  assert.equal(stockOf(id), 3);
  assert.equal((await b.client.get(`/api/orders/${order.id}`)).status, 404);
  assert.equal((await b.client.post(`/api/orders/${order.id}/cancel`)).status, 404);
  const c = await a.client.post(`/api/orders/${order.id}/cancel`);
  assert.equal(c.body.order.status, 'cancelled');
  assert.equal(stockOf(id), 5);
});

async function newOrder() {
  const buyer = await registerUser(srv.base);
  const id = productId('AirPods Max – Vendor');
  db.run('UPDATE products SET stock = 50 WHERE id = ?', [id]);
  await buyer.client.post('/api/cart/items', { productId: id, quantity: 1 });
  const order = (await buyer.client.post('/api/orders', { deliveryMode: 'bateau-premium', customerName: 'Payeur', customerPhone: '0102030405' })).body.order;
  return { buyer, order };
}

test('paiement : le navigateur ne peut pas declarer une commande payee', async () => {
  const { buyer, order } = await newOrder();
  const cfg = await buyer.client.get('/api/payments/config');
  assert.equal(cfg.body.mode, 'manual');
  const pay = await buyer.client.post('/api/payments/wave/checkout', { orderId: order.id });
  assert.equal(pay.status, 200);
  assert.equal(pay.body.mode, 'manual');
  // Tentatives de forcer le statut
  assert.equal((await buyer.client.post(`/api/admin/orders/${order.id}/confirm-payment`, {})).status, 403);
  assert.equal((await buyer.client.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' })).status, 403);
  const fake = await new Client(srv.base).req('POST', '/api/payments/wave/webhook', undefined, {});
  assert.equal(fake.status, 401);
  assert.equal((await buyer.client.get(`/api/orders/${order.id}`)).body.order.payment_status, 'pending');
});

test('paiement manuel confirme par l’admin, puis suivi des statuts', async () => {
  const { buyer, order } = await newOrder();
  const notYet = await admin.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' });
  assert.equal(notYet.status, 409);
  const ok = await admin.post(`/api/admin/orders/${order.id}/confirm-payment`, { reference: 'WAVE-TX-123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.order.status, 'paid');
  const again = await admin.post(`/api/admin/orders/${order.id}/confirm-payment`, {});
  assert.equal(again.body.alreadyPaid, true);
  for (const s of ['processing', 'shipped', 'delivered']) {
    const r = await admin.patch(`/api/admin/orders/${order.id}/status`, { status: s });
    assert.equal(r.status, 200, s);
  }
  const back = await admin.patch(`/api/admin/orders/${order.id}/status`, { status: 'processing' });
  assert.equal(back.status, 409);
  const mine = await buyer.client.get(`/api/orders/${order.id}`);
  assert.equal(mine.body.order.history.length, 5);
  const notes = await buyer.client.get('/api/account/notifications');
  assert.ok(notes.body.notifications.some(n => /Livrée/.test(n.title)));
  const log = await admin.get('/api/admin/logs');
  assert.ok(log.body.logs.some(l => l.action === 'order.confirm_payment' && l.target_id === order.id));
});

function signedWebhook(event, secret = 'secret-webhook-de-test', ts = Math.floor(Date.now() / 1000)) {
  const body = JSON.stringify(event);
  const sig = crypto.createHmac('sha256', secret).update(ts + body).digest('hex');
  return fetch(`${srv.base}/api/payments/wave/webhook`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'wave-signature': `t=${ts},v1=${sig}` }, body
  }).then(async r => ({ status: r.status, body: await r.json() }));
}

test('webhook Wave signe : marque la commande payee ; montant faux ou signature fausse ignores', async () => {
  const { order } = await newOrder();
  const wrongSecret = await signedWebhook({ type: 'checkout.session.completed', data: { id: 'cos-1', client_reference: order.reference, amount: String(order.total), currency: 'XOF', payment_status: 'succeeded' } }, 'mauvais-secret');
  assert.equal(wrongSecret.status, 401);
  const old = await signedWebhook({ type: 'checkout.session.completed', data: { id: 'cos-1', client_reference: order.reference, amount: String(order.total), currency: 'XOF', payment_status: 'succeeded' } }, undefined, Math.floor(Date.now() / 1000) - 3600);
  assert.equal(old.status, 401);
  const wrongAmount = await signedWebhook({ type: 'checkout.session.completed', data: { id: 'cos-2', client_reference: order.reference, amount: '100', currency: 'XOF', payment_status: 'succeeded' } });
  assert.equal(wrongAmount.body.applied, false);
  assert.equal(db.get('SELECT status FROM orders WHERE id = ?', [order.id]).status, 'pending_payment');
  const good = await signedWebhook({ type: 'checkout.session.completed', data: { id: 'cos-3', client_reference: order.reference, amount: String(order.total), currency: 'XOF', payment_status: 'succeeded' } });
  assert.equal(good.status, 200);
  const row = db.get('SELECT status, payment_status FROM orders WHERE id = ?', [order.id]);
  assert.equal(row.status, 'paid');
  assert.equal(row.payment_status, 'paid');
  const replay = await signedWebhook({ type: 'checkout.session.completed', data: { id: 'cos-3', client_reference: order.reference, amount: String(order.total), currency: 'XOF', payment_status: 'succeeded' } });
  assert.equal(replay.status, 200);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM order_status_history WHERE order_id = ? AND to_status = ?', [order.id, 'paid']).n, 1);
});

test('frais de livraison : bareme de l’ancienne page', () => {
  const { computeShipping } = require('../services/shipping');
  const phone = { subcategory: 'phone', quantity: 1 };
  const computer = { subcategory: 'computer', quantity: 1 };
  const shoe = { subcategory: 'ordinary', weight: 1, length: 33, width: 22, height: 12, quantity: 1 };
  assert.equal(computeShipping([phone], 'avion-premium').fee, 50000);
  assert.equal(computeShipping([computer], 'avion-premium').fee, 100000);
  assert.equal(computeShipping([shoe], 'avion-economique').fee, 20000);
  assert.equal(computeShipping([shoe], 'bateau-economique').fee, 23000); // minimum
  assert.equal(computeShipping([phone, computer], 'bateau-premium').fee, 35000 + 45000);
  assert.throws(() => computeShipping([phone], 'avion-economique'));
});

test('persistance : les donnees sont bien dans le fichier SQLite', () => {
  const Database = require('better-sqlite3');
  const raw = new Database(process.env.DB_PATH, { readonly: true });
  const n = raw.prepare('SELECT COUNT(*) AS n FROM orders').get().n;
  raw.close();
  assert.ok(n >= 4);
});

test('alertes favoris : baisse de prix et retour en stock notifies', async () => {
  const { client } = await registerUser(srv.base);
  const id = productId('iPhone 15 – Vendor');
  db.run('UPDATE products SET stock = 0 WHERE id = ?', [id]);
  await client.post('/api/favorites', { productId: id });
  await admin.patch(`/api/admin/products/${id}`, { stock: 4 });
  await admin.patch(`/api/admin/products/${id}`, { price: 14990 });
  const n = (await client.get('/api/account/notifications')).body.notifications;
  assert.ok(n.some(x => x.type === 'favorite_stock'));
  assert.ok(n.some(x => x.type === 'favorite_price' && /14/.test(x.body)));
  await client.put('/api/account/preferences', { notifFavorites: false });
  await admin.patch(`/api/admin/products/${id}`, { price: 13990 });
  const after = (await client.get('/api/account/notifications')).body.notifications;
  assert.equal(after.filter(x => x.type === 'favorite_price').length, 1);
});

test('confidentialite : personnalisation desactivee = aucune recherche enregistree', async () => {
  const { client, user } = await registerUser(srv.base);
  await client.put('/api/account/preferences', { personalization: false });
  await client.get('/api/search?q=iphone');
  await client.post('/api/memory/viewed', { productTitle: 'iPhone 16 – Vendor' });
  assert.equal(db.get('SELECT COUNT(*) AS n FROM search_history WHERE user_id = ?', [user.id]).n, 0);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM viewed_products WHERE user_id = ?', [user.id]).n, 0);
  await client.put('/api/account/preferences', { personalization: true });
  await client.get('/api/search?q=iphone');
  assert.equal(db.get('SELECT COUNT(*) AS n FROM search_history WHERE user_id = ?', [user.id]).n, 1);
});
