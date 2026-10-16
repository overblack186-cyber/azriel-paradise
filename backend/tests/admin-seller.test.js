/**
 * Administration (Ismo), gestion des vendeurs, suspensions, suppressions.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setupEnv, startServer, Client, registerUser, createAdmin } = require('./helpers');

setupEnv();
let srv, db, admin;
before(async () => {
  srv = await startServer();
  db = require('../db/database');
  admin = (await createAdmin(srv.base, 'Ismo', 'ismo@azriel.ci', 'admin-tres-solide-123')).client;
});
after(async () => { await srv.close(); db.close(); });

test('admin Ismo : connexion par identifiant ET par e-mail ; le nom seul ne suffit pas', async () => {
  const byMail = await new Client(srv.base).post('/api/auth/login', { identifier: 'ismo@azriel.ci', password: 'admin-tres-solide-123' });
  assert.equal(byMail.status, 200);
  assert.equal(byMail.body.user.role, 'admin');
  const noPwd = await new Client(srv.base).post('/api/auth/login', { identifier: 'Ismo', password: '' });
  assert.equal(noPwd.status, 400);
  const badPwd = await new Client(srv.base).post('/api/auth/login', { identifier: 'Ismo', password: 'mauvais' });
  assert.equal(badPwd.status, 401);
  const stats = await admin.get('/api/admin/stats');
  assert.equal(stats.status, 200);
  assert.ok(stats.body.users.total >= 1);
});

test('routes admin interdites aux acheteurs et vendeurs, meme en forgeant la requete', async () => {
  const { client } = await registerUser(srv.base);
  for (const [m, url] of [['get', '/api/admin/stats'], ['get', '/api/admin/users'], ['get', '/api/admin/orders'], ['patch', '/api/admin/users/1/status'], ['del', '/api/admin/users/1']]) {
    const r = await client[m](url, m === 'get' ? undefined : { status: 'banned', reason: 'x', confirm: 'Ismo' });
    assert.equal(r.status, 403, url);
  }
});

test('liste et recherche des utilisateurs, distinction acheteurs / vendeurs', async () => {
  await registerUser(srv.base, { username: 'Aminata', email: 'aminata@test.ci' });
  const r = await admin.get('/api/admin/users?q=aminat');
  assert.equal(r.body.users.length, 1);
  assert.equal(r.body.users[0].role, 'buyer');
  assert.equal(r.body.users[0].password_hash, undefined);
  const buyers = await admin.get('/api/admin/users?role=buyer');
  assert.ok(buyers.body.users.every(u => u.role === 'buyer'));
});

test('vendeur : demande -> validation admin -> produits ; propriete verifiee', async () => {
  const s1 = await registerUser(srv.base);
  const s2 = await registerUser(srv.base);
  assert.equal((await s1.client.get('/api/seller/products')).status, 403);
  const req1 = await s1.client.post('/api/account/seller-request', { shopName: 'Boutique Un' });
  assert.equal(req1.body.user.sellerStatus, 'pending');
  assert.equal((await s1.client.get('/api/seller/products')).status, 403); // pas encore approuve
  await s2.client.post('/api/account/seller-request', { shopName: 'Boutique Deux' });
  const pending = await admin.get('/api/admin/users?sellerStatus=pending');
  assert.equal(pending.body.users.length, 2);
  assert.equal((await admin.patch(`/api/admin/users/${s1.user.id}/seller`, { action: 'approve' })).body.user.role, 'seller');
  await admin.patch(`/api/admin/users/${s2.user.id}/seller`, { action: 'approve' });

  const created = await s1.client.post('/api/seller/products', {
    title: 'Casquette Boutique Un', category: 'sneakers', price: 5000, stock: 3, seller_id: s2.user.id
  });
  assert.equal(created.status, 201);
  const pid = created.body.product.id;
  assert.equal(created.body.product.seller_id, s1.user.id); // seller_id force par le serveur
  assert.equal((await s1.client.post('/api/seller/products', { title: 'X', category: 'inconnue', price: 5, stock: -1 })).status, 400);

  // Visible publiquement
  assert.ok((await new Client(srv.base).get('/api/products')).body.products.some(p => p.id === pid));

  // Le vendeur 2 ne peut ni modifier ni supprimer le produit du vendeur 1, ni un produit de la plateforme
  assert.equal((await s2.client.patch(`/api/seller/products/${pid}`, { price: 1 })).status, 404);
  assert.equal((await s2.client.del(`/api/seller/products/${pid}`)).status, 404);
  const platform = db.get('SELECT id FROM products WHERE seller_id IS NULL LIMIT 1').id;
  assert.equal((await s2.client.patch(`/api/seller/products/${platform}`, { price: 1 })).status, 404);
  assert.equal(db.get('SELECT price FROM products WHERE id = ?', [pid]).price, 5000);

  // Le proprietaire peut modifier
  assert.equal((await s1.client.patch(`/api/seller/products/${pid}`, { price: 6000 })).body.product.price, 6000);

  // Blocage par l'admin : le vendeur ne peut pas republier
  await admin.patch(`/api/admin/products/${pid}/status`, { status: 'blocked', reason: 'Photo non conforme' });
  assert.equal((await s1.client.patch(`/api/seller/products/${pid}`, { status: 'active' })).status, 409);
  assert.ok(!(await new Client(srv.base).get('/api/products')).body.products.some(p => p.id === pid));

  // Un vendeur ne peut pas acheter son propre produit
  await admin.patch(`/api/admin/products/${pid}/status`, { status: 'active' });
  assert.equal((await s1.client.post('/api/cart/items', { productId: pid })).status, 403);

  // Commande d'un acheteur : le vendeur ne voit que SES lignes
  const buyer = await registerUser(srv.base);
  await buyer.client.post('/api/cart/items', { productId: pid, quantity: 1 });
  await buyer.client.post('/api/cart/items', { productId: platform, quantity: 1 });
  const order = (await buyer.client.post('/api/orders', { deliveryMode: 'bateau-premium', customerName: 'Acheteur', customerPhone: '0102030405' })).body.order;
  const sellerOrders = await s1.client.get('/api/seller/orders');
  assert.equal(sellerOrders.body.orders.length, 1);
  assert.equal(sellerOrders.body.orders[0].items.length, 1);
  assert.equal(sellerOrders.body.orders[0].customer_phone, null); // non payee : coordonnees masquees
  assert.equal((await s2.client.get('/api/seller/orders')).body.orders.length, 0);
  assert.ok(order.id);

  // Retrait des droits : produits masques, espace vendeur ferme
  await admin.patch(`/api/admin/users/${s1.user.id}/seller`, { action: 'revoke', reason: 'Test' });
  assert.equal((await s1.client.get('/api/seller/products')).status, 403);
  assert.ok(!(await new Client(srv.base).get('/api/products')).body.products.some(p => p.id === pid));
});

test('suspension : deconnexion immediate et connexion refusee, puis reactivation', async () => {
  const { client, user, data } = await registerUser(srv.base);
  const noReason = await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'suspended' });
  assert.equal(noReason.status, 400);
  const r = await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'suspended', reason: 'Comportement abusif', days: 7 });
  assert.equal(r.body.user.status, 'suspended');
  assert.equal((await client.get('/api/account')).status, 401);
  const login = await new Client(srv.base).post('/api/auth/login', { identifier: data.username, password: data.password });
  assert.equal(login.status, 403);
  assert.equal(login.body.code, 'ACCOUNT_SUSPENDED');
  await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'active' });
  assert.equal((await new Client(srv.base).post('/api/auth/login', { identifier: data.username, password: data.password })).status, 200);
});

test('bannissement ; impossible sur un admin ou sur soi-meme', async () => {
  const { user, data } = await registerUser(srv.base);
  await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'banned', reason: 'Fraude' });
  const login = await new Client(srv.base).post('/api/auth/login', { identifier: data.username, password: data.password });
  assert.equal(login.body.code, 'ACCOUNT_BANNED');
  const ismo = db.get("SELECT id FROM users WHERE username = 'Ismo'").id;
  assert.equal((await admin.patch(`/api/admin/users/${ismo}/status`, { status: 'banned', reason: 'x' })).status, 403);
  assert.equal((await admin.del(`/api/admin/users/${ismo}`, { confirm: 'Ismo' })).status, 403);
});

test('suppression d’un compte : confirmation exacte, anonymisation, commandes conservees', async () => {
  const { client, user } = await registerUser(srv.base, { username: 'ASupprimer', email: 'sup@test.ci' });
  const pid = db.get("SELECT id FROM products WHERE title = 'B30 – Vendor'").id;
  await client.post('/api/favorites', { productId: pid });
  await client.post('/api/cart/items', { productId: pid });
  await client.post('/api/orders', { deliveryMode: 'bateau-premium', customerName: 'Nom Réel', customerPhone: '0102030405' });
  assert.equal((await admin.del(`/api/admin/users/${user.id}`, { confirm: 'mauvais' })).status, 400);
  assert.equal((await admin.del(`/api/admin/users/${user.id}`, { confirm: 'asupprimer' })).status, 200);
  const row = db.get('SELECT * FROM users WHERE id = ?', [user.id]);
  assert.equal(row.status, 'deleted');
  assert.equal(row.email, null);
  assert.equal(row.password_hash, null);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM favorites WHERE user_id = ?', [user.id]).n, 0);
  const order = db.get('SELECT * FROM orders WHERE user_id = ?', [user.id]);
  assert.ok(order);
  assert.equal(order.customer_name, 'Client supprimé');
  assert.equal((await client.get('/api/account')).status, 401);
  const log = await admin.get('/api/admin/logs');
  assert.ok(log.body.logs.some(l => l.action === 'user.delete' && l.target_id === user.id));
});

test('admin : gestion des produits et categories', async () => {
  const cat = await admin.post('/api/admin/categories', { slug: 'accessoires', name: 'Accessoires' });
  assert.equal(cat.status, 201);
  const p = await admin.post('/api/admin/products', { title: 'Coque iPhone', category: 'accessoires', price: 2500, stock: 20 });
  assert.equal(p.status, 201);
  assert.equal((await admin.del(`/api/admin/products/${p.body.product.id}`)).status, 400); // sans confirmation
  const del = await admin.del(`/api/admin/products/${p.body.product.id}`, { confirm: true });
  assert.equal(del.body.mode, 'deleted');
});
