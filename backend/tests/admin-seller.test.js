// Administration, vendeurs, suspensions, bannissements, suppressions, images.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { setup, registerUser, createAdmin } from './helpers.js';

let ctx, admin;
before(async () => { ctx = await setup(); admin = (await createAdmin(ctx, 'Ismo', 'ismo@azriel.ci', 'admin-tres-solide-123')).client; });

const ORDER = { deliveryMode: 'bateau-premium', customerName: 'Acheteur', customerPhone: '0102030405' };

test('routes admin interdites aux non-admins, même en forgeant la requête', async () => {
  const { client } = await registerUser(ctx);
  const [ismo] = await ctx.db.query("select id from profiles where username = 'Ismo'");
  for (const [m, url] of [['get', '/api/admin/stats'], ['get', '/api/admin/users'], ['get', '/api/admin/orders'], ['patch', `/api/admin/users/${ismo.id}/status`], ['del', `/api/admin/users/${ismo.id}`]]) {
    assert.equal((await client[m](url, m === 'get' ? undefined : { status: 'banned', reason: 'x', confirm: 'Ismo' })).status, 403, url);
  }
  assert.equal((await ctx.client().get('/api/admin/stats')).status, 401);
});

test('statistiques et recherche d’utilisateurs (sans données sensibles)', async () => {
  await registerUser(ctx, { username: 'Aminata', email: 'aminata@test.ci' });
  const s = await admin.get('/api/admin/stats');
  assert.equal(s.status, 200);
  assert.ok(s.body.users.total >= 2);
  const r = await admin.get('/api/admin/users?q=aminat');
  assert.equal(r.body.users.length, 1);
  assert.equal(r.body.users[0].role, 'buyer');
  assert.equal(r.body.users[0].password, undefined);
});

test('vendeur : demande → validation admin → produits ; propriété vérifiée ; blocage ; retrait', async () => {
  const s1 = await registerUser(ctx);
  const s2 = await registerUser(ctx);
  assert.equal((await s1.client.get('/api/seller/products')).status, 403);
  assert.equal((await s1.client.post('/api/account/seller-request', { shopName: 'Boutique Un' })).body.user.sellerStatus, 'pending');
  assert.equal((await s1.client.get('/api/seller/products')).status, 403);
  await s2.client.post('/api/account/seller-request', { shopName: 'Boutique Deux' });
  assert.equal((await admin.get('/api/admin/users?sellerStatus=pending')).body.users.length, 2);
  assert.equal((await admin.patch(`/api/admin/users/${s1.user.id}/seller`, { action: 'approve' })).body.user.role, 'seller');
  await admin.patch(`/api/admin/users/${s2.user.id}/seller`, { action: 'approve' });

  const created = await s1.client.post('/api/seller/products', { title: 'Casquette Boutique Un', category: 'sneakers', price: 5000, stock: 3, seller_id: s2.user.id });
  assert.equal(created.status, 201);
  const pid = created.body.product.id;
  assert.equal(created.body.product.seller_id, s1.user.id);
  assert.equal((await s1.client.post('/api/seller/products', { title: 'X', category: 'inconnue', price: 5, stock: -1 })).status, 400);
  assert.ok((await ctx.client().get('/api/products')).body.products.some(p => p.id === pid));

  assert.equal((await s2.client.patch(`/api/seller/products/${pid}`, { price: 1 })).status, 404);
  assert.equal((await s2.client.del(`/api/seller/products/${pid}`)).status, 404);
  const [platform] = await ctx.db.query('select id from products where seller_id is null limit 1');
  assert.equal((await s2.client.patch(`/api/seller/products/${platform.id}`, { price: 1 })).status, 404);
  assert.equal((await s1.client.patch(`/api/seller/products/${pid}`, { price: 6000 })).body.product.price, 6000);

  await admin.patch(`/api/admin/products/${pid}/status`, { status: 'blocked', reason: 'Photo non conforme' });
  assert.equal((await s1.client.patch(`/api/seller/products/${pid}`, { status: 'active' })).status, 409);
  assert.ok(!(await ctx.client().get('/api/products')).body.products.some(p => p.id === pid));
  await admin.patch(`/api/admin/products/${pid}/status`, { status: 'active' });
  assert.equal((await s1.client.post('/api/cart/items', { productId: pid })).status, 403);

  // Fermeture temporaire de la boutique : produits masques
  await s1.client.patch('/api/seller/profile', { shopClosed: true });
  assert.ok(!(await ctx.client().get('/api/products')).body.products.some(p => p.id === pid));
  await s1.client.patch('/api/seller/profile', { shopClosed: false });

  const buyer = await registerUser(ctx);
  await buyer.client.post('/api/cart/items', { productId: pid, quantity: 1 });
  await buyer.client.post('/api/cart/items', { productId: platform.id, quantity: 1 });
  assert.equal((await buyer.client.post('/api/orders', ORDER)).status, 201);
  const so = (await s1.client.get('/api/seller/orders')).body.orders;
  assert.equal(so.length, 1);
  assert.equal(so[0].items.length, 1);
  assert.equal(so[0].customer_phone, null);
  assert.equal((await s2.client.get('/api/seller/orders')).body.orders.length, 0);

  await admin.patch(`/api/admin/users/${s1.user.id}/seller`, { action: 'revoke', reason: 'Test' });
  assert.equal((await s1.client.get('/api/seller/products')).status, 403);
  assert.ok(!(await ctx.client().get('/api/products')).body.products.some(p => p.id === pid));
});

test('images : contenu vérifié (vraie image exigée), téléversement vers le stockage', async () => {
  const s = await registerUser(ctx);
  await s.client.post('/api/account/seller-request', { shopName: 'Boutique Photos' });
  await admin.patch(`/api/admin/users/${s.user.id}/seller`, { action: 'approve' });
  const pid = (await s.client.post('/api/seller/products', { title: 'Sac Photo', category: 'sneakers', price: 9000, stock: 2 })).body.product.id;
  const fake = new FormData();
  fake.append('images', new File([new TextEncoder().encode('<script>alert(1)</script>')], 'photo.jpg', { type: 'image/jpeg' }));
  assert.equal((await s.client.req('POST', `/api/seller/products/${pid}/images`, fake)).status, 400);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const real = new FormData();
  real.append('images', new File([png], 'photo.png', { type: 'image/png' }));
  const r = await s.client.req('POST', `/api/seller/products/${pid}/images`, real);
  assert.equal(r.status, 201);
  assert.match(r.body.product.image_url, /^https:\/\/storage\.test\/images\/products\//);
  const imgId = r.body.product.images[0].id;
  assert.equal((await s.client.del(`/api/seller/products/${pid}/images/${imgId}`)).body.product.image_url, null);
  assert.equal(ctx.supa.uploads.size, 0);
});

test('suspension : déconnexion immédiate, connexion refusée, puis réactivation', async () => {
  const { client, user, data } = await registerUser(ctx);
  assert.equal((await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'suspended' })).status, 400);
  assert.equal((await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'suspended', reason: 'Abus', days: 7 })).body.user.status, 'suspended');
  assert.equal((await client.get('/api/account')).status, 401);
  const login = await ctx.client().post('/api/auth/login', { identifier: data.username, password: data.password });
  assert.equal(login.status === 403 || login.status === 401, true);
  await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'active' });
  assert.equal((await ctx.client().post('/api/auth/login', { identifier: data.username, password: data.password })).status, 200);
});

test('bannissement ; impossible sur un admin ou sur soi-même', async () => {
  const { user, data } = await registerUser(ctx);
  await admin.patch(`/api/admin/users/${user.id}/status`, { status: 'banned', reason: 'Fraude' });
  assert.notEqual((await ctx.client().post('/api/auth/login', { identifier: data.username, password: data.password })).status, 200);
  const [ismo] = await ctx.db.query("select id from profiles where username = 'Ismo'");
  assert.equal((await admin.patch(`/api/admin/users/${ismo.id}/status`, { status: 'banned', reason: 'x' })).status, 403);
  assert.equal((await admin.del(`/api/admin/users/${ismo.id}`, { confirm: 'Ismo' })).status, 403);
});

test('suppression par l’admin : confirmation exacte, commandes conservées anonymisées, journal', async () => {
  const { client, user } = await registerUser(ctx, { username: 'ASupprimer', email: 'sup@test.ci' });
  const [p] = await ctx.db.query("select id from products where title = 'B30 – Vendor'");
  await client.post('/api/favorites', { productId: p.id });
  await client.post('/api/cart/items', { productId: p.id });
  await client.post('/api/orders', { ...ORDER, customerName: 'Nom Réel' });
  const [order] = await ctx.db.query('select id from orders where user_id = $1', [user.id]);
  assert.equal((await admin.del(`/api/admin/users/${user.id}`, { confirm: 'mauvais' })).status, 400);
  assert.equal((await admin.del(`/api/admin/users/${user.id}`, { confirm: 'asupprimer' })).status, 200);
  assert.equal((await ctx.db.query('select 1 from profiles where id = $1', [user.id])).length, 0);
  const [kept] = await ctx.db.query('select user_id, customer_name from orders where id = $1', [order.id]);
  assert.equal(kept.user_id, null);
  assert.equal(kept.customer_name, 'Client supprimé');
  assert.ok((await admin.get('/api/admin/logs')).body.logs.some(l => l.action === 'user.delete'));
});

test('admin : produits plateforme, catégories, suppression avec confirmation', async () => {
  assert.equal((await admin.post('/api/admin/categories', { slug: 'accessoires', name: 'Accessoires' })).status, 201);
  const p = await admin.post('/api/admin/products', { title: 'Coque iPhone', category: 'accessoires', price: 2500, stock: 20 });
  assert.equal(p.status, 201);
  assert.equal((await admin.del(`/api/admin/products/${p.body.product.id}`)).status, 400);
  assert.equal((await admin.del(`/api/admin/products/${p.body.product.id}`, { confirm: true })).body.mode, 'deleted');
});
