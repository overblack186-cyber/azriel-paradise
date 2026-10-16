// /api/seller : vendeurs APPROUVES uniquement (verifie cote serveur).
// Chaque operation sur un produit verifie que products.seller_id = vendeur connecte.
import { Hono } from 'hono';
import { v, validate, parseId, PHONE_RE, EMAIL_RE } from '../lib/validate.js';
import { badRequest, notFound, conflict, readJson } from '../lib/http.js';
import { requireSeller } from '../middleware.js';
import { toPublicUser, updateProfile, productById, productsBySeller, createProduct, updateProduct, categoryExists, syncMainImage } from '../repos.js';
import { notifyFavoriteWatchers } from '../services/audit.js';
import { readImages, randomName, MAX_IMAGES_PER_PRODUCT } from '../services/images.js';
import { listForSeller } from '../services/orders.js';

export const seller = new Hono();
seller.use('*', requireSeller);

export function productSchema(partial, { allowStatus = true } = {}) {
  const opt = { optional: partial };
  const s = {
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
  if (allowStatus) s.status = v.string({ oneOf: ['active', 'hidden'], optional: true });
  return s;
}

export async function checkProductData(db, data, existing = null) {
  if (data.category !== undefined && !(await categoryExists(db, data.category))) throw badRequest('Catégorie inconnue.', { category: 'Catégorie inconnue.' });
  const price = data.price ?? (existing && existing.price);
  if (data.old_price !== undefined && data.old_price <= price) throw badRequest('L’ancien prix doit être supérieur au prix actuel.', { old_price: 'Doit être supérieur au prix.' });
}

async function ownProduct(c) {
  const p = await productById(c.get('db'), parseId(c.req.param('id')));
  if (!p || p.seller_id !== c.get('user').id || p.status === 'removed') throw notFound('Produit introuvable.');
  return p;
}

seller.get('/dashboard', async (c) => {
  const id = c.get('user').id;
  const [stats] = await c.get('db').query(
    `select
       (select count(*)::int from products where seller_id = $1 and status = 'active') as active_products,
       (select count(*)::int from products where seller_id = $1 and status in ('hidden','blocked')) as hidden_products,
       (select count(*)::int from products where seller_id = $1 and status = 'active' and stock = 0) as out_of_stock,
       (select count(distinct order_id)::int from order_items where seller_id = $1) as orders,
       (select coalesce(sum(i.unit_price * i.quantity), 0)::float8 from order_items i join orders o on o.id = i.order_id
          where i.seller_id = $1 and o.payment_status = 'paid' and o.status <> 'cancelled') as revenue_paid`, [id]);
  return c.json({ ok: true, stats, shop: { name: c.get('user').shop_name, description: c.get('user').shop_description } });
});

seller.patch('/profile', async (c) => {
  const body = await readJson(c);
  const data = validate(body, {
    shopName: v.string({ min: 2, max: 80, optional: true }),
    shopDescription: v.string({ max: 1000, optional: true }),
    shopPhone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide.' }),
    shopEmail: v.string({ max: 254, pattern: EMAIL_RE, optional: true, lower: true, label: 'Adresse e-mail invalide.' }),
    shopClosed: v.bool({ optional: true }),
    shopPreparationDays: v.int({ min: 0, max: 60, optional: true })
  });
  const map = { shopName: 'shop_name', shopDescription: 'shop_description', shopPhone: 'shop_phone', shopEmail: 'shop_email', shopClosed: 'shop_closed', shopPreparationDays: 'shop_preparation_days' };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== undefined) updates[col] = data[k];
    else if (body[k] === '' && k !== 'shopName') updates[col] = '';
  }
  return c.json({ ok: true, user: toPublicUser(await updateProfile(c.get('db'), c.get('user').id, updates)) });
});

seller.post('/logo', async (c) => {
  const [img] = await readImages(c, 1);
  const supa = c.get('auth')();
  const url = await supa.upload(randomName(`logos/${c.get('user').id}`, img.ext), img.bytes, img.type);
  const oldPath = supa.pathFromUrl(c.get('user').shop_logo_url);
  const user = await updateProfile(c.get('db'), c.get('user').id, { shop_logo_url: url });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});

seller.delete('/logo', async (c) => {
  const supa = c.get('auth')();
  const oldPath = supa.pathFromUrl(c.get('user').shop_logo_url);
  const user = await updateProfile(c.get('db'), c.get('user').id, { shop_logo_url: '' });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});

seller.get('/products', async (c) => c.json({ ok: true, products: await productsBySeller(c.get('db'), c.get('user').id) }));

seller.post('/products', async (c) => {
  const db = c.get('db');
  const data = validate(await readJson(c), productSchema(false));
  await checkProductData(db, data);
  const [dup] = await db.query('select 1 from products where lower(title) = lower($1)', [data.title]);
  if (dup) throw conflict('Un produit porte déjà ce titre. Choisissez un titre plus précis.');
  // seller_id impose par le serveur : impossible de creer un produit au nom d'un autre vendeur.
  const product = await createProduct(db, data, c.get('user').id, c.get('user').shop_name || c.get('user').username);
  return c.json({ ok: true, product }, 201);
});

seller.patch('/products/:id', async (c) => {
  const db = c.get('db');
  const product = await ownProduct(c);
  const data = validate(await readJson(c), productSchema(true));
  await checkProductData(db, data, product);
  if (product.status === 'blocked' && data.status) throw conflict('Ce produit a été bloqué par l’administration et ne peut pas être republié.');
  if (data.title) {
    const [dup] = await db.query('select 1 from products where lower(title) = lower($1) and id <> $2', [data.title, product.id]);
    if (dup) throw conflict('Un produit porte déjà ce titre.');
  }
  const updated = await updateProduct(db, product.id, data);
  await notifyFavoriteWatchers(db, product, updated);
  return c.json({ ok: true, product: updated });
});

seller.delete('/products/:id', async (c) => {
  const db = c.get('db');
  const product = await ownProduct(c);
  await db.query("update products set status = 'removed', updated_at = now() where id = $1", [product.id]);
  await db.query('delete from cart_items where product_id = $1', [product.id]);
  return c.json({ ok: true });
});

seller.post('/products/:id/images', async (c) => {
  const db = c.get('db');
  const product = await ownProduct(c);
  const files = await readImages(c, 5);
  const [{ n }] = await db.query('select count(*)::int as n from product_images where product_id = $1', [product.id]);
  if (n + files.length > MAX_IMAGES_PER_PRODUCT) throw badRequest(`${MAX_IMAGES_PER_PRODUCT} images maximum par produit.`);
  const supa = c.get('auth')();
  let pos = n;
  for (const f of files) {
    const path = randomName(`products/${product.id}`, f.ext);
    const url = await supa.upload(path, f.bytes, f.type);
    await db.query('insert into product_images (product_id, url, storage_path, position) values ($1, $2, $3, $4)', [product.id, url, path, pos++]);
  }
  await syncMainImage(db, product.id);
  return c.json({ ok: true, product: await productById(db, product.id) }, 201);
});

seller.delete('/products/:id/images/:imageId', async (c) => {
  const db = c.get('db');
  const product = await ownProduct(c);
  const [img] = await db.query('select * from product_images where id = $1 and product_id = $2', [parseId(c.req.param('imageId')), product.id]);
  if (!img) throw notFound('Image introuvable.');
  await db.query('delete from product_images where id = $1', [img.id]);
  await syncMainImage(db, product.id);
  if (img.storage_path) await c.get('auth')().remove(img.storage_path);
  return c.json({ ok: true, product: await productById(db, product.id) });
});

seller.get('/orders', async (c) => c.json({ ok: true, orders: await listForSeller(c.get('db'), c.get('user').id) }));
