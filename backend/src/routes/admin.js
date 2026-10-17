// /api/admin : role "admin" OBLIGATOIRE, verifie cote serveur sur CHAQUE route.
// Un administrateur ne peut ni suspendre, ni bannir, ni supprimer, ni modifier un
// AUTRE administrateur ou lui-meme. Chaque action est journalisee (admin_logs).
import { Hono } from 'hono';
import { v, validate, parseId, parseUuid } from '../lib/validate.js';
import { badRequest, notFound, forbidden, conflict, readJson } from '../lib/http.js';
import { requireAdmin } from '../middleware.js';
import { toPublicUser, getProfile, updateProfile, productById, productsBySeller, createProduct, updateProduct, listCategories, withImages } from '../repos.js';
import { logAdmin, listAdminLogs, notify, notifyFavoriteWatchers } from '../services/audit.js';
import * as orders from '../services/orders.js';
import { productSchema, checkProductData } from './seller.js';
import { deleteAccount } from './account.js';
import { siteUrl } from './auth.js';
import { threadPayload, addMessage, supportConversation, sending, bodySchema } from './community.js';

export const admin = new Hono();
admin.use('*', requireAdmin);

const page = (c) => ({
  limit: Math.min(200, Math.max(1, parseInt(c.req.query('limit'), 10) || 50)),
  offset: Math.max(0, parseInt(c.req.query('offset'), 10) || 0)
});
const like = (q) => `%${q.replace(/[%_\\]/g, m => '\\' + m)}%`;
const qparam = (c) => (typeof c.req.query('q') === 'string' ? c.req.query('q').trim().slice(0, 100) : '');

async function targetUser(c) {
  const user = await getProfile(c.get('db'), parseUuid(c.req.param('id')));
  if (!user) throw notFound('Utilisateur introuvable.');
  if (user.id === c.get('user').id) throw forbidden('Vous ne pouvez pas effectuer cette action sur votre propre compte.');
  if (user.role === 'admin') throw forbidden('Les comptes administrateurs ne sont pas modifiables depuis l’interface.');
  return user;
}

// ------------------------------------------------------------------- Stats
admin.get('/stats', async (c) => {
  const db = c.get('db');
  const [users] = await db.query(`select count(*)::int as total,
      count(*) filter (where role = 'buyer')::int as buyers, count(*) filter (where role = 'seller')::int as sellers,
      count(*) filter (where role = 'admin')::int as admins, count(*) filter (where status = 'suspended')::int as suspended,
      count(*) filter (where status = 'banned')::int as banned, count(*) filter (where seller_status = 'pending')::int as pending_sellers,
      count(*) filter (where created_at >= now() - interval '7 days')::int as new_7d,
      (select count(*)::int from reports where status = 'open') as open_reports
    from profiles`);
  const [products] = await db.query(`select count(*) filter (where status = 'active')::int as active,
      count(*) filter (where status = 'hidden')::int as hidden, count(*) filter (where status = 'blocked')::int as blocked,
      count(*) filter (where status = 'active' and stock = 0)::int as out_of_stock from products where status <> 'removed'`);
  const [ord] = await db.query(`select count(*)::int as total,
      count(*) filter (where status = 'pending_payment')::int as pending_payment, count(*) filter (where status = 'paid')::int as paid,
      count(*) filter (where status = 'processing')::int as processing, count(*) filter (where status = 'shipped')::int as shipped,
      count(*) filter (where status = 'delivered')::int as delivered, count(*) filter (where status = 'cancelled')::int as cancelled,
      coalesce(sum(total) filter (where payment_status = 'paid' and status <> 'cancelled'), 0)::float8 as revenue,
      coalesce(sum(total) filter (where payment_status = 'paid' and status <> 'cancelled' and paid_at >= now() - interval '30 days'), 0)::float8 as revenue_30d
    from orders`);
  return c.json({
    ok: true, users, products, orders: ord,
    recentOrders: (await orders.adminList(db, { limit: 5 })).orders,
    topSearches: await db.query('select query, count(*)::int as occurrences from search_history group by query order by occurrences desc, max(id) desc limit 8'),
    topViewed: await db.query('select product_title, count(*)::int as views from viewed_products group by product_title order by views desc limit 8')
  });
});

// ------------------------------------------------------------ Utilisateurs
admin.get('/users', async (c) => {
  const db = c.get('db');
  const where = ['true'];
  const params = [];
  const q = qparam(c);
  if (q) { params.push(like(q)); const n = params.length; where.push(`(username ilike $${n} or email ilike $${n} or name ilike $${n} or phone ilike $${n})`); }
  const role = c.req.query('role'); const status = c.req.query('status'); const ss = c.req.query('sellerStatus');
  if (['buyer', 'seller', 'admin'].includes(role)) { params.push(role); where.push(`role = $${params.length}`); }
  if (['active', 'suspended', 'banned'].includes(status)) { params.push(status); where.push(`status = $${params.length}`); }
  if (['none', 'pending', 'approved', 'rejected', 'revoked'].includes(ss)) { params.push(ss); where.push(`seller_status = $${params.length}`); }
  const { limit, offset } = page(c);
  const w = where.join(' and ');
  const [{ total }] = await db.query(`select count(*)::int as total from profiles where ${w}`, params);
  const rows = await db.query(
    `select *, (select count(*)::int from orders o where o.user_id = profiles.id) as order_count,
       (select count(*)::int from products p where p.seller_id = profiles.id and p.status <> 'removed') as product_count
     from profiles where ${w} order by created_at desc limit $${params.length + 1} offset $${params.length + 2}`, [...params, limit, offset]);
  return c.json({ ok: true, total, users: rows.map(r => ({ ...toPublicUser(r), orderCount: r.order_count, productCount: r.product_count })) });
});

admin.get('/users/:id', async (c) => {
  const db = c.get('db');
  const user = await getProfile(db, parseUuid(c.req.param('id')));
  if (!user) throw notFound('Utilisateur introuvable.');
  const [activity] = await db.query(`select
      (select count(*)::int from orders where user_id = $1) as orders,
      (select coalesce(sum(total), 0)::float8 from orders where user_id = $1 and payment_status = 'paid') as spent,
      (select count(*)::int from favorites where user_id = $1) as favorites,
      (select count(*)::int from products where seller_id = $1 and status <> 'removed') as products,
      (select count(*)::int from auth.sessions where user_id = $1) as active_sessions`, [user.id]);
  return c.json({
    ok: true, user: toPublicUser(user), activity,
    orders: (await orders.listForUser(db, user.id)).slice(0, 20),
    products: user.seller_status === 'approved' ? await productsBySeller(db, user.id) : [],
    logs: await listAdminLogs(db, { targetType: 'user', targetId: user.id, limit: 30 })
  });
});

admin.patch('/users/:id/status', async (c) => {
  const db = c.get('db');
  const user = await targetUser(c);
  const data = validate(await readJson(c), {
    status: v.string({ oneOf: ['active', 'suspended', 'banned'] }),
    reason: v.string({ max: 300, optional: true }),
    days: v.int({ min: 1, max: 3650, optional: true })
  });
  if (data.status !== 'active' && !data.reason) throw badRequest('Indiquez le motif.', { reason: 'Motif requis.' });
  const until = data.status === 'suspended' && data.days ? new Date(Date.now() + data.days * 86400_000) : null;
  const updated = await updateProfile(db, user.id, { status: data.status, status_reason: data.status === 'active' ? null : data.reason, suspended_until: until });
  const auth = c.get('auth')();
  // Blocage aussi au niveau de Supabase Auth (empeche le renouvellement de session).
  const hours = data.status === 'banned' ? '876000h' : data.status === 'suspended' ? `${(data.days || 3650) * 24}h` : 'none';
  await auth.updateUser(user.id, { ban_duration: hours });
  if (data.status !== 'active') await db.query('delete from auth.sessions where user_id = $1', [user.id]); // deconnexion immediate
  if (data.status === 'banned') await db.query("update products set status = 'hidden' where seller_id = $1 and status = 'active'", [user.id]);
  await logAdmin(c, `user.${data.status}`, 'user', user.id, { username: user.username, reason: data.reason || null, until });
  return c.json({ ok: true, user: toPublicUser(updated) });
});

admin.patch('/users/:id/seller', async (c) => {
  const db = c.get('db');
  const user = await targetUser(c);
  const { action, reason } = validate(await readJson(c), {
    action: v.string({ oneOf: ['approve', 'reject', 'revoke'] }), reason: v.string({ max: 300, optional: true })
  });
  let updated;
  if (action === 'approve') {
    if (!['pending', 'rejected', 'revoked'].includes(user.seller_status)) throw conflict('Aucune demande vendeur à approuver.');
    updated = await updateProfile(db, user.id, { seller_status: 'approved', role: 'seller' });
    await notify(db, user.id, { type: 'seller', title: 'Votre espace vendeur est activé', body: 'Vous pouvez publier vos produits.', link: '#/seller' });
  } else if (action === 'reject') {
    if (user.seller_status !== 'pending') throw conflict('Aucune demande en attente.');
    updated = await updateProfile(db, user.id, { seller_status: 'rejected' });
    await notify(db, user.id, { type: 'seller', title: 'Demande vendeur refusée', body: reason || null });
  } else {
    if (user.role !== 'seller') throw conflict('Cet utilisateur n’est pas vendeur.');
    updated = await updateProfile(db, user.id, { seller_status: 'revoked', role: 'buyer', shop_verified: false });
    await db.query("update products set status = 'hidden' where seller_id = $1 and status = 'active'", [user.id]);
    await notify(db, user.id, { type: 'seller', title: 'Droits vendeur retirés', body: reason || null });
  }
  await logAdmin(c, `seller.${action}`, 'user', user.id, { username: user.username, reason: reason || null });
  return c.json({ ok: true, user: toPublicUser(updated) });
});

// Badge « vendeur certifié » : visible par tous sur la boutique et les produits.
admin.patch('/users/:id/verified', async (c) => {
  const user = await targetUser(c);
  const { verified } = validate(await readJson(c), { verified: v.bool() });
  if (verified && user.role !== 'seller') throw conflict('Seul un vendeur approuvé peut être certifié.');
  const updated = await updateProfile(c.get('db'), user.id, { shop_verified: verified });
  if (verified) await notify(c.get('db'), user.id, { type: 'seller', title: 'Votre boutique est certifiée', body: 'Le badge « Vendeur certifié » apparaît sur votre boutique.', link: '#/boutique/' + user.id });
  await logAdmin(c, verified ? 'seller.verify' : 'seller.unverify', 'user', user.id, { username: user.username });
  return c.json({ ok: true, user: toPublicUser(updated) });
});

admin.post('/users/:id/reset-link', async (c) => {
  const user = await targetUser(c);
  if (!user.email) throw conflict('Ce compte n’a pas d’adresse e-mail.');
  const link = await c.get('auth')().generateRecoveryLink(user.email, `${siteUrl(c)}/`);
  await logAdmin(c, 'user.reset_link', 'user', user.id, { username: user.username });
  // Lien renvoye une seule fois a l'administrateur ; il n'est pas journalise.
  return c.json({ ok: true, resetUrl: link, expiresInHours: 1 });
});

admin.delete('/users/:id', async (c) => {
  const user = await targetUser(c);
  const { confirm } = validate(await readJson(c), { confirm: v.string({ max: 60 }) });
  if (confirm.toLowerCase() !== user.username.toLowerCase()) throw badRequest('Confirmation incorrecte : saisissez exactement le nom d’utilisateur.', { confirm: 'Ne correspond pas.' });
  await logAdmin(c, 'user.delete', 'user', user.id, { username: user.username });
  await deleteAccount(c, user.id);
  return c.json({ ok: true, message: 'Compte supprimé (données personnelles effacées, commandes conservées anonymisées).' });
});

// ---------------------------------------------------------------- Produits
admin.get('/products', async (c) => {
  const db = c.get('db');
  const where = ['true'];
  const params = [];
  const q = qparam(c);
  if (q) { params.push(like(q)); where.push(`(p.title ilike $${params.length} or p.brand ilike $${params.length})`); }
  const st = c.req.query('status');
  if (['active', 'hidden', 'blocked', 'removed'].includes(st)) { params.push(st); where.push(`p.status = $${params.length}`); }
  const { limit, offset } = page(c);
  const w = where.join(' and ');
  const [{ total }] = await db.query(`select count(*)::int as total from products p where ${w}`, params);
  const rows = await db.query(
    `select p.*, u.shop_name as seller_shop, u.username as seller_username from products p left join profiles u on u.id = p.seller_id
     where ${w} order by p.id desc limit $${params.length + 1} offset $${params.length + 2}`, [...params, limit, offset]);
  return c.json({ ok: true, total, products: await withImages(db, rows) });
});

admin.post('/products', async (c) => {
  const db = c.get('db');
  const data = validate(await readJson(c), productSchema(false, { allowStatus: false }));
  await checkProductData(db, data);
  const [dup] = await db.query('select 1 from products where lower(title) = lower($1)', [data.title]);
  if (dup) throw conflict('Un produit porte déjà ce titre.');
  const product = await createProduct(db, data, null);
  await logAdmin(c, 'product.create', 'product', product.id, { title: product.title });
  return c.json({ ok: true, product }, 201);
});

admin.patch('/products/:id', async (c) => {
  const db = c.get('db');
  const product = await productById(db, parseId(c.req.param('id')));
  if (!product) throw notFound('Produit introuvable.');
  const data = validate(await readJson(c), productSchema(true, { allowStatus: false }));
  await checkProductData(db, data, product);
  const updated = await updateProduct(db, product.id, data);
  await notifyFavoriteWatchers(db, product, updated);
  await logAdmin(c, 'product.update', 'product', product.id, { title: product.title, fields: Object.keys(data) });
  return c.json({ ok: true, product: updated });
});

admin.patch('/products/:id/status', async (c) => {
  const db = c.get('db');
  const product = await productById(db, parseId(c.req.param('id')));
  if (!product) throw notFound('Produit introuvable.');
  const { status, reason } = validate(await readJson(c), {
    status: v.string({ oneOf: ['active', 'hidden', 'blocked'] }), reason: v.string({ max: 300, optional: true })
  });
  await db.query('update products set status = $1, updated_at = now() where id = $2', [status, product.id]);
  if (product.seller_id && status === 'blocked') {
    await notify(db, product.seller_id, { type: 'product', title: `Produit bloqué : ${product.title}`, body: reason || null, link: '#/seller' });
  }
  await logAdmin(c, `product.${status}`, 'product', product.id, { title: product.title, reason: reason || null });
  return c.json({ ok: true, product: await productById(db, product.id) });
});

admin.delete('/products/:id', async (c) => {
  const db = c.get('db');
  const product = await productById(db, parseId(c.req.param('id')));
  if (!product) throw notFound('Produit introuvable.');
  if ((await readJson(c)).confirm !== true) throw badRequest('Confirmation requise ({ "confirm": true }).');
  const [used] = await db.query('select 1 from order_items where product_id = $1 limit 1', [product.id]);
  let mode;
  if (used) {
    await db.query("update products set status = 'removed', updated_at = now() where id = $1", [product.id]);
    await db.query('delete from cart_items where product_id = $1', [product.id]);
    mode = 'removed';
  } else {
    const paths = (await db.query('select storage_path from product_images where product_id = $1 and storage_path is not null', [product.id])).map(r => r.storage_path);
    await db.query('delete from products where id = $1', [product.id]);
    for (const p of paths) await c.get('auth')().remove(p);
    mode = 'deleted';
  }
  await logAdmin(c, `product.${mode}`, 'product', product.id, { title: product.title });
  return c.json({ ok: true, mode, message: mode === 'deleted' ? 'Produit supprimé définitivement.' : 'Produit retiré du catalogue (conservé car présent dans des commandes).' });
});

// -------------------------------------------------------------- Categories
admin.get('/categories', async (c) => c.json({ ok: true, categories: await listCategories(c.get('db'), { includeInactive: true }) }));

admin.post('/categories', async (c) => {
  const db = c.get('db');
  const data = validate(await readJson(c), {
    slug: v.string({ min: 2, max: 40, pattern: /^[a-z0-9-]+$/, label: 'Minuscules, chiffres et tirets uniquement.' }),
    name: v.string({ min: 2, max: 60 }), position: v.int({ min: 0, max: 999, optional: true })
  });
  const [exists] = await db.query('select 1 from categories where slug = $1', [data.slug]);
  if (exists) throw conflict('Cette catégorie existe déjà.');
  const [r] = await db.query('insert into categories (slug, name, position) values ($1, $2, $3) returning id', [data.slug, data.name, data.position ?? 50]);
  await logAdmin(c, 'category.create', 'category', r.id, data);
  return c.json({ ok: true, categories: await listCategories(db, { includeInactive: true }) }, 201);
});

admin.patch('/categories/:id', async (c) => {
  const db = c.get('db');
  const id = parseId(c.req.param('id'));
  const [cat] = await db.query('select * from categories where id = $1', [id]);
  if (!cat) throw notFound('Catégorie introuvable.');
  const data = validate(await readJson(c), {
    name: v.string({ min: 2, max: 60, optional: true }), position: v.int({ min: 0, max: 999, optional: true }), active: v.bool({ optional: true })
  });
  await db.query('update categories set name = $1, position = $2, active = $3 where id = $4',
    [data.name ?? cat.name, data.position ?? cat.position, data.active ?? cat.active, id]);
  await logAdmin(c, 'category.update', 'category', id, data);
  return c.json({ ok: true, categories: await listCategories(db, { includeInactive: true }) });
});

// --------------------------------------------------------------- Commandes
admin.get('/orders', async (c) => {
  const st = c.req.query('status');
  return c.json({ ok: true, ...(await orders.adminList(c.get('db'), { status: orders.STATUS_LABELS[st] ? st : undefined, q: qparam(c), ...page(c) })) });
});

admin.get('/orders/:id', async (c) => {
  const db = c.get('db');
  const order = await orders.getOrder(db, parseId(c.req.param('id')));
  if (!order) throw notFound('Commande introuvable.');
  order.payments = await db.query('select id, provider, provider_ref, amount, status, created_at, updated_at from payments where order_id = $1', [order.id]);
  order.customer = order.user_id ? toPublicUser(await getProfile(db, order.user_id)) : null;
  return c.json({ ok: true, order });
});

admin.patch('/orders/:id/status', async (c) => {
  const id = parseId(c.req.param('id'));
  const { status, note } = validate(await readJson(c), {
    status: v.string({ oneOf: ['processing', 'shipped', 'delivered', 'cancelled'] }), note: v.string({ max: 300, optional: true })
  });
  const order = await orders.changeStatus(c.get('db'), id, status, { by: c.get('user').id, source: 'admin', note: note || null });
  await logAdmin(c, `order.${status}`, 'order', id, { reference: order.reference, note: note || null });
  return c.json({ ok: true, order });
});

admin.post('/orders/:id/confirm-payment', async (c) => {
  const db = c.get('db');
  const id = parseId(c.req.param('id'));
  const { reference, note } = validate(await readJson(c), {
    reference: v.string({ max: 100, optional: true }), note: v.string({ max: 300, optional: true })
  });
  const order = await orders.getOrder(db, id);
  if (!order) throw notFound('Commande introuvable.');
  const { order: updated, alreadyPaid } = await orders.markPaid(db, id, {
    provider: 'wave_manual', providerRef: reference ? `manual:${reference}` : null, amount: order.total,
    by: c.get('user').id, source: 'admin', note: note || 'Paiement Wave vérifié manuellement par un administrateur'
  });
  await logAdmin(c, 'order.confirm_payment', 'order', id, { reference: order.reference, waveReference: reference || null });
  return c.json({ ok: true, order: updated, alreadyPaid });
});

admin.get('/payments', async (c) => {
  const { limit, offset } = page(c);
  return c.json({
    ok: true,
    payments: await c.get('db').query(
      `select p.id, p.order_id, o.reference, p.provider, p.provider_ref, p.amount, p.status, p.last_event, p.created_at, p.updated_at,
              u.username as confirmed_by_username
       from payments p join orders o on o.id = p.order_id left join profiles u on u.id = p.confirmed_by
       order by p.id desc limit $1 offset $2`, [limit, offset])
  });
});

// --------------------------------------------------------------- Messagerie
// Support : conversations entre un utilisateur et l'equipe (tous les admins y repondent).
// Moderation : lecture seule des conversations acheteur <-> vendeur.
admin.get('/conversations', async (c) => {
  const kind = c.req.query('kind') === 'shop' ? 'shop' : 'support';
  const q = qparam(c);
  const params = [kind];
  let extra = '';
  if (q) { params.push(like(q)); extra = ` and (b.username ilike $2 or s.username ilike $2 or s.shop_name ilike $2)`; }
  const rows = await c.get('db').query(
    `select c.id, c.kind, c.last_message_at, c.seller_read_at, b.id as buyer_id, b.username as buyer_username, b.role as buyer_role,
            s.id as seller_id, s.username as seller_username, s.shop_name,
            (select body from messages m where m.conversation_id = c.id order by m.id desc limit 1) as last_body,
            (select count(*) from messages m where m.conversation_id = c.id) as total,
            (select count(*) from messages m where m.conversation_id = c.id and m.sender_id = c.buyer_id
               and m.created_at > coalesce(c.seller_read_at, '-infinity'::timestamptz)) as unread
       from conversations c join profiles b on b.id = c.buyer_id left join profiles s on s.id = c.seller_id
      where c.kind = $1 ${extra} and exists (select 1 from messages m where m.conversation_id = c.id)
      order by c.last_message_at desc limit 200`, params);
  return c.json({
    ok: true,
    conversations: rows.map(r => ({
      id: r.id, kind: r.kind, lastMessageAt: r.last_message_at, lastMessage: r.last_body, total: Number(r.total),
      unread: r.kind === 'support' ? Number(r.unread) : 0,
      buyer: { id: r.buyer_id, username: r.buyer_username, role: r.buyer_role },
      seller: r.seller_id ? { id: r.seller_id, username: r.seller_username, shopName: r.shop_name } : null
    }))
  });
});

async function anyConversation(c) {
  const [conv] = await c.get('db').query('select * from conversations where id = $1', [parseId(c.req.param('id'))]);
  if (!conv) throw notFound('Conversation introuvable.');
  return conv;
}

admin.get('/conversations/:id', async (c) => {
  const db = c.get('db');
  const conv = await anyConversation(c);
  const payload = await threadPayload(db, conv, c.get('user').id, { asAdmin: true });
  if (conv.kind === 'support') await db.query('update conversations set seller_read_at = now() where id = $1', [conv.id]);
  await db.query('update notifications set read_at = now() where user_id = $1 and link = $2 and read_at is null', [c.get('user').id, `#/admin?tab=messages&c=${conv.id}`]);
  return c.json({ ok: true, ...payload });
});

admin.post('/conversations/:id', sending, async (c) => {
  const conv = await anyConversation(c);
  if (conv.kind !== 'support') throw forbidden('Les conversations entre acheteurs et vendeurs sont en lecture seule. Écrivez directement à l’utilisateur.');
  const { body } = validate(await readJson(c), bodySchema);
  const message = await addMessage(c, conv, body, { asTeam: true });
  await logAdmin(c, 'message.reply', 'user', conv.buyer_id, null);
  return c.json({ ok: true, message }, 201);
});

// Ecrire a un acheteur ou un vendeur (certification, probleme signale...).
admin.post('/users/:id/message', sending, async (c) => {
  const user = await targetUser(c);
  const { body } = validate(await readJson(c), bodySchema);
  const conv = await supportConversation(c.get('db'), user.id);
  const message = await addMessage(c, conv, body, { asTeam: true });
  await logAdmin(c, 'message.send', 'user', user.id, { username: user.username });
  return c.json({ ok: true, conversationId: conv.id, message }, 201);
});

// ----------------------------------------------------------- Signalements
admin.get('/reports', async (c) => {
  const st = c.req.query('status');
  const ok = ['open', 'resolved'].includes(st);
  return c.json({
    ok: true,
    reports: await c.get('db').query(
      `select r.*, u.username from reports r left join profiles u on u.id = r.user_id ${ok ? 'where r.status = $1' : ''} order by r.id desc limit 200`, ok ? [st] : [])
  });
});

admin.patch('/reports/:id', async (c) => {
  const db = c.get('db');
  const id = parseId(c.req.param('id'));
  const { status, note } = validate(await readJson(c), {
    status: v.string({ oneOf: ['open', 'resolved'] }), note: v.string({ max: 500, optional: true })
  });
  const [r] = await db.query('select * from reports where id = $1', [id]);
  if (!r) throw notFound('Signalement introuvable.');
  await db.query(`update reports set status = $1, admin_note = coalesce($2, admin_note),
      resolved_at = case when $1 = 'resolved' then now() else null end where id = $3`, [status, note || null, id]);
  if (status === 'resolved' && r.user_id) await notify(db, r.user_id, { type: 'support', title: 'Votre signalement a été traité', body: note || null });
  await logAdmin(c, `report.${status}`, 'report', id, { note: note || null });
  return c.json({ ok: true });
});

admin.get('/logs', async (c) => c.json({ ok: true, logs: await listAdminLogs(c.get('db'), page(c)) }));

