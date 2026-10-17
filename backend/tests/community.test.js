// Vendeurs publics, page boutique, certification et messagerie acheteur <-> vendeur.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { setup, registerUser, createAdmin } from './helpers.js';

let ctx, admin, shop, buyer, other, pid;
before(async () => {
  ctx = await setup();
  admin = (await createAdmin(ctx, 'Ismo', 'ismo@azriel.ci', 'admin-tres-solide-123')).client;
  shop = await registerUser(ctx, { username: 'KoffiStore' });
  await shop.client.post('/api/account/seller-request', { shopName: 'Boutique Koffi', shopDescription: 'Montres et sacs' });
  await admin.patch(`/api/admin/users/${shop.user.id}/seller`, { action: 'approve' });
  pid = (await shop.client.post('/api/seller/products', { title: 'Sac Koffi en cuir', category: 'sneakers', price: 15000, stock: 4 })).body.product.id;
  buyer = await registerUser(ctx, { username: 'Awa' });
  other = await registerUser(ctx, { username: 'Curieux' });
});

test('recherche de vendeurs : seuls les vendeurs approuvés et actifs', async () => {
  const anon = ctx.client();
  const all = (await anon.get('/api/sellers')).body.sellers;
  assert.deepEqual(all.map(s => s.shopName), ['Boutique Koffi']);
  assert.equal(all[0].productCount, 1);
  assert.equal(all[0].email, undefined);
  assert.equal((await anon.get('/api/sellers?q=koff')).body.sellers.length, 1);
  assert.equal((await anon.get('/api/sellers?q=montres')).body.sellers.length, 1);
  assert.equal((await anon.get('/api/sellers?q=inexistant')).body.sellers.length, 0);
  assert.equal((await anon.get('/api/sellers?q=%25')).body.sellers.length, 0);
  assert.equal((await anon.get(`/api/sellers/${buyer.user.id}`)).status, 404);
});

test('page boutique : profil public et produits visibles par tous', async () => {
  const r = await ctx.client().get(`/api/sellers/${shop.user.id}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.seller.shopName, 'Boutique Koffi');
  assert.deepEqual(r.body.products.map(p => p.id), [pid]);
  assert.equal((await ctx.client().get('/api/sellers/pas-un-uuid')).status, 400);
});

test('certification : réservée aux admins, badge visible sur boutique et produits', async () => {
  assert.equal((await shop.client.patch(`/api/admin/users/${shop.user.id}/verified`, { verified: true })).status, 403);
  assert.equal((await admin.patch(`/api/admin/users/${buyer.user.id}/verified`, { verified: true })).status, 409);
  assert.equal((await admin.patch(`/api/admin/users/${shop.user.id}/verified`, { verified: true })).body.user.shopVerified, true);
  assert.equal((await ctx.client().get(`/api/sellers/${shop.user.id}`)).body.seller.verified, true);
  assert.equal((await ctx.client().get(`/api/products/item/${pid}`)).body.product.seller.verified, true);
  // Le vendeur ne peut pas se certifier lui-meme via son profil.
  await shop.client.patch('/api/seller/profile', { shop_verified: false, shopVerified: false });
  assert.equal((await ctx.client().get(`/api/sellers/${shop.user.id}`)).body.seller.verified, true);
});

test('messagerie : connexion requise, conversation privée, réponses, non lus', async () => {
  assert.equal((await ctx.client().post('/api/messages', { sellerId: shop.user.id, body: 'Bonjour' })).status, 401);
  assert.equal((await shop.client.post('/api/messages', { sellerId: shop.user.id, body: 'Moi' })).status, 400);
  assert.equal((await buyer.client.post('/api/messages', { sellerId: other.user.id, body: 'Pas vendeur' })).status, 404);
  assert.equal((await buyer.client.post('/api/messages', { sellerId: shop.user.id, body: '   ' })).status, 400);

  const first = await buyer.client.post('/api/messages', { sellerId: shop.user.id, productId: pid, body: 'Le sac est-il disponible ?' });
  assert.equal(first.status, 201);
  const cid = first.body.conversationId;
  const again = await buyer.client.post('/api/messages', { sellerId: shop.user.id, body: 'Et en noir ?' });
  assert.equal(again.body.conversationId, cid);

  const inbox = (await shop.client.get('/api/messages')).body;
  assert.equal(inbox.unread, 2);
  assert.equal(inbox.conversations[0].other.name, 'Awa');
  assert.equal(inbox.conversations[0].role, 'seller');
  const notifs = (await shop.client.get('/api/account/notifications')).body.notifications.filter(n => n.type === 'message');
  assert.equal(notifs.length, 1, 'une seule notification non lue par conversation');

  // Un tiers ne voit pas la conversation et ne peut pas y ecrire.
  assert.equal((await other.client.get(`/api/messages/${cid}`)).status, 404);
  assert.equal((await other.client.post(`/api/messages/${cid}`, { body: 'intrus' })).status, 404);

  const thread = (await shop.client.get(`/api/messages/${cid}`)).body;
  assert.equal(thread.messages.length, 2);
  assert.match(thread.messages[0].body, /Sac Koffi en cuir/);
  assert.equal(thread.messages[0].mine, false);
  assert.equal((await shop.client.get('/api/messages')).body.unread, 0);

  assert.equal((await shop.client.post(`/api/messages/${cid}`, { body: 'Oui, disponible en noir.' })).status, 201);
  const b = (await buyer.client.get('/api/messages')).body;
  assert.equal(b.unread, 1);
  assert.equal(b.conversations[0].other.name, 'Boutique Koffi');
  assert.equal(b.conversations[0].other.verified, true);
  assert.equal((await buyer.client.get(`/api/messages/${cid}`)).body.messages[2].body, 'Oui, disponible en noir.');
});

test('boutique fermée ou vendeur retiré : invisible dans la recherche', async () => {
  await shop.client.patch('/api/seller/profile', { shopClosed: true });
  assert.equal((await ctx.client().get('/api/sellers')).body.sellers.length, 0);
  assert.equal((await ctx.client().get(`/api/sellers/${shop.user.id}`)).status, 404);
  await shop.client.patch('/api/seller/profile', { shopClosed: false });
  await admin.patch(`/api/admin/users/${shop.user.id}/seller`, { action: 'revoke' });
  assert.equal((await ctx.client().get('/api/sellers')).body.sellers.length, 0);
  const [p] = await ctx.db.query('select shop_verified from profiles where id = $1', [shop.user.id]);
  assert.equal(p.shop_verified, false);
});

test('support : un utilisateur écrit à l’équipe, tous les admins sont prévenus et répondent', async () => {
  const evane = (await createAdmin(ctx, 'Evane', 'evane@azriel.ci', 'admin-tres-solide-456')).client;
  const r = await buyer.client.post('/api/messages/support', { body: 'Ma commande n’est pas arrivée.' });
  assert.equal(r.status, 201);
  const cid = r.body.conversationId;
  assert.equal((await admin.post('/api/messages/support', { body: 'x' })).status, 400);
  for (const a of [admin, evane]) {
    const n = (await a.get('/api/account/notifications')).body.notifications.find(x => x.type === 'message');
    assert.equal(n.link, `#/admin?tab=messages&c=${cid}`);
  }
  const list = (await admin.get('/api/admin/conversations?kind=support')).body.conversations;
  assert.equal(list[0].buyer.username, 'Awa');
  assert.equal(list[0].unread, 1);
  assert.equal((await evane.post(`/api/admin/conversations/${cid}`, { body: 'Nous vérifions, merci.' })).status, 201);
  const t = (await buyer.client.get(`/api/messages/${cid}`)).body;
  assert.equal(t.conversation.other.name, 'Équipe Azriel Paradise');
  assert.equal(t.messages[1].author, 'Équipe Azriel Paradise');
  assert.equal(t.messages[1].mine, false);
  // Les non-admins n'ont pas acces aux routes de moderation.
  assert.equal((await buyer.client.get('/api/admin/conversations')).status, 403);
  assert.equal((await other.client.get(`/api/messages/${cid}`)).status, 404);
});

test('admin : écrit à un vendeur, lit les conversations acheteur-vendeur sans pouvoir y écrire', async () => {
  const w = await admin.post(`/api/admin/users/${shop.user.id}/message`, { body: 'Votre boutique est certifiée.' });
  assert.equal(w.status, 201);
  const inbox = (await shop.client.get('/api/messages')).body.conversations;
  assert.ok(inbox.some(x => x.kind === 'support' && x.unread === 1 && x.other.name === 'Équipe Azriel Paradise'));
  assert.equal((await shop.client.post(`/api/messages/${w.body.conversationId}`, { body: 'Merci !' })).status, 201);

  const shopConvs = (await admin.get('/api/admin/conversations?kind=shop')).body.conversations;
  assert.equal(shopConvs.length, 1);
  assert.equal(shopConvs[0].seller.shopName, 'Boutique Koffi');
  const t = (await admin.get(`/api/admin/conversations/${shopConvs[0].id}`)).body;
  assert.ok(t.messages.length >= 3);
  assert.equal(t.conversation.participants.buyer.username, 'Awa');
  assert.equal((await admin.post(`/api/admin/conversations/${shopConvs[0].id}`, { body: 'intrusion' })).status, 403);
  const [ismo] = await ctx.db.query("select id from profiles where username = 'Ismo'");
  assert.equal((await admin.post(`/api/admin/users/${ismo.id}/message`, { body: 'moi' })).status, 403);
});

test('inscription : choix acheteur ou vendeur ; le vendeur reste en attente de validation', async () => {
  const bad = await ctx.client().post('/api/auth/register', { username: 'SansBoutique', email: 'sb@test.ci', password: 'motdepasse-solide', accountType: 'seller' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fields.shopName);
  const s = await registerUser(ctx, { username: 'NouveauVendeur', accountType: 'seller', shopName: 'Chez Nouveau', role: 'admin', seller_status: 'approved' });
  assert.equal(s.user.role, 'buyer');
  assert.equal(s.user.sellerStatus, 'pending');
  assert.equal(s.user.shopName, 'Chez Nouveau');
  assert.equal((await s.client.get('/api/seller/products')).status, 403);
  const n = (await admin.get('/api/account/notifications')).body.notifications.find(x => x.title === 'Nouvelle demande vendeur');
  assert.ok(n);
  const b = await registerUser(ctx, { username: 'SimpleAcheteur', accountType: 'buyer', shopName: 'ignoré' });
  assert.equal(b.user.sellerStatus, 'none');
  assert.equal(b.user.shopName, null);
});

test('un administrateur peut aussi tenir une boutique (vendeur + admin)', async () => {
  const s = await registerUser(ctx, { username: 'VendeurAdmin', email: 'va@test.ci', password: 'motdepasse-solide', accountType: 'seller', shopName: 'Shopify store' });
  await admin.patch(`/api/admin/users/${s.user.id}/seller`, { action: 'approve' });
  const pid2 = (await s.client.post('/api/seller/products', { title: 'Produit de VendeurAdmin', category: 'sneakers', price: 9000, stock: 2 })).body.product.id;
  // Promotion comme le script supabase/promouvoir-administrateur-vendeur.sql
  await ctx.db.query("update profiles set role = 'admin' where id = $1", [s.user.id]);
  assert.equal((await s.client.get('/api/admin/stats')).status, 200);
  assert.equal((await s.client.get('/api/seller/products')).status, 200);
  assert.equal((await s.client.post('/api/seller/products', { title: 'Second produit VA', category: 'sneakers', price: 9000, stock: 2 })).status, 201);
  assert.ok((await ctx.client().get('/api/products')).body.products.some(p => p.id === pid2));
  assert.ok((await ctx.client().get('/api/sellers')).body.sellers.some(x => x.shopName === 'Shopify store'));
});
