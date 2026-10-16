/**
 * db/repositories/productRepository.js
 * ----------------------------------------------------------------------------
 * Acces au catalogue produit. La base est desormais la SOURCE DE VERITE du
 * catalogue : le frontend affiche les produits renvoyes par l'API, et les
 * commandes lisent les prix ici (jamais ceux envoyes par le navigateur).
 *
 * Visibilite publique d'un produit : status = 'active' ET (produit de la
 * plateforme OU vendeur actif et approuve). Les fonctions "publiques"
 * (getAll, getByTitle, getByCategory...) appliquent ce filtre ; elles sont
 * utilisees par la recherche, l'IA et les recommandations.
 * ----------------------------------------------------------------------------
 */

const db = require('../database');
const { PRODUCTS, INITIAL_STOCK, CATEGORIES } = require('../catalogSeed');

const PUBLIC_FILTER = `p.status = 'active' AND (p.seller_id IS NULL OR EXISTS (
  SELECT 1 FROM users s WHERE s.id = p.seller_id AND s.status = 'active' AND s.role = 'seller' AND s.shop_closed = 0))`;

const SELECT = `SELECT p.*, u.shop_name AS seller_shop, u.username AS seller_username
  FROM products p LEFT JOIN users u ON u.id = p.seller_id`;

function seedIfEmpty() {
  const { count } = db.get('SELECT COUNT(*) as count FROM products');
  if (count > 0) return;
  db.transaction(() => {
    const insCat = 'INSERT OR IGNORE INTO categories (slug, name, position) VALUES (?, ?, ?)';
    CATEGORIES.forEach(c => db.run(insCat, [c.slug, c.name, c.position]));
    PRODUCTS.forEach(p => {
      const r = db.run(
        `INSERT INTO products (title, category, subcategory, brand, price, in_stock, stock, description, image_url,
           weight, length, width, height, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'active', datetime('now'), datetime('now'))`,
        [p.title, p.category, p.subcategory, p.brand, p.price, INITIAL_STOCK, p.description, p.image_url,
          p.weight, p.length, p.width, p.height]
      );
      if (p.image_url) {
        db.run('INSERT INTO product_images (product_id, url, position) VALUES (?, ?, 0)', [r.lastInsertRowid, p.image_url]);
      }
    });
  });
  console.log(`[productRepository] Catalogue initialise avec ${PRODUCTS.length} produits.`);
}

function imagesFor(productIds) {
  if (!productIds.length) return {};
  const rows = db.all(
    `SELECT id, product_id, url, position FROM product_images
     WHERE product_id IN (${productIds.map(() => '?').join(',')}) ORDER BY position, id`,
    productIds
  );
  const map = {};
  rows.forEach(r => { (map[r.product_id] = map[r.product_id] || []).push({ id: r.id, url: r.url }); });
  return map;
}

/** Forme renvoyee par l'API. Conserve les noms de colonnes historiques
 *  (title, category, price, in_stock, image_url...) utilises par l'IA. */
function withImages(rows) {
  const map = imagesFor(rows.map(r => r.id));
  return rows.map(r => ({
    ...r,
    in_stock: r.stock > 0 ? 1 : 0,
    images: map[r.id] || (r.image_url ? [{ id: null, url: r.image_url }] : []),
    seller: r.seller_id ? { id: r.seller_id, shopName: r.seller_shop || r.seller_username } : null
  }));
}

// ---------------------------- Lecture publique ----------------------------

function getAll() {
  return withImages(db.all(`${SELECT} WHERE ${PUBLIC_FILTER} ORDER BY p.id ASC`));
}

function getByTitle(title) {
  return withImages(db.all(`${SELECT} WHERE ${PUBLIC_FILTER} AND p.title = ?`, [title]))[0];
}

function getByCategory(category) {
  return withImages(db.all(`${SELECT} WHERE ${PUBLIC_FILTER} AND p.category = ? ORDER BY p.id`, [category]));
}

function getPublicById(id) {
  return withImages(db.all(`${SELECT} WHERE ${PUBLIC_FILTER} AND p.id = ?`, [id]))[0];
}

// ------------------------- Lecture interne / admin -------------------------

function getById(id) {
  return withImages(db.all(`${SELECT} WHERE p.id = ?`, [id]))[0];
}

function listBySeller(sellerId) {
  return withImages(db.all(`${SELECT} WHERE p.seller_id = ? AND p.status != 'removed' ORDER BY p.id DESC`, [sellerId]));
}

function adminList({ q = '', status, sellerId, limit = 100, offset = 0 }) {
  const where = ['1=1'];
  const params = [];
  if (q) { where.push("(p.title LIKE ? ESCAPE '\\' OR p.brand LIKE ? ESCAPE '\\')"); const l = `%${q.replace(/[%_]/g, m => '\\' + m)}%`; params.push(l, l); }
  if (status) { where.push('p.status = ?'); params.push(status); }
  if (sellerId === 'platform') where.push('p.seller_id IS NULL');
  else if (sellerId) { where.push('p.seller_id = ?'); params.push(sellerId); }
  const rows = db.all(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY p.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const { total } = db.get(`SELECT COUNT(*) AS total FROM products p WHERE ${where.join(' AND ')}`, params);
  return { total, products: withImages(rows) };
}

// --------------------------------- Ecriture --------------------------------

const EDITABLE = ['title', 'category', 'subcategory', 'brand', 'price', 'old_price', 'is_promo', 'stock',
  'description', 'image_url', 'weight', 'length', 'width', 'height', 'status'];

function create(data, sellerId = null) {
  const r = db.run(
    `INSERT INTO products (title, category, subcategory, brand, vendor, price, old_price, is_promo, stock, in_stock,
       description, image_url, weight, length, width, height, status, seller_id, created_at, updated_at)
     VALUES (@title, @category, @subcategory, @brand, @vendor, @price, @old_price, @is_promo, @stock, @in_stock,
       @description, @image_url, @weight, @length, @width, @height, @status, @seller_id, datetime('now'), datetime('now'))`,
    {
      title: data.title, category: data.category, subcategory: data.subcategory || 'ordinary',
      brand: data.brand || null, vendor: data.vendor || 'Asriel Paradise', price: data.price,
      old_price: data.old_price ?? null, is_promo: data.is_promo ? 1 : 0, stock: data.stock ?? 0,
      in_stock: (data.stock ?? 0) > 0 ? 1 : 0, description: data.description || null,
      image_url: data.image_url || null, weight: data.weight || 0, length: data.length || 0,
      width: data.width || 0, height: data.height || 0, status: data.status || 'active', seller_id: sellerId
    }
  );
  if (data.image_url) {
    db.run('INSERT INTO product_images (product_id, url, position) VALUES (?, ?, 0)', [r.lastInsertRowid, data.image_url]);
  }
  return getById(r.lastInsertRowid);
}

function update(id, data) {
  const sets = [];
  const params = {};
  for (const key of EDITABLE) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      sets.push(`${key} = @${key}`);
      params[key] = key === 'is_promo' ? (data[key] ? 1 : 0) : data[key];
    }
  }
  if (Object.prototype.hasOwnProperty.call(data, 'stock')) {
    sets.push('in_stock = @in_stock');
    params.in_stock = data.stock > 0 ? 1 : 0;
  }
  if (!sets.length) return getById(id);
  sets.push("updated_at = datetime('now')");
  db.run(`UPDATE products SET ${sets.join(', ')} WHERE id = @id`, { ...params, id });
  return getById(id);
}

function setStatus(id, status) {
  db.run("UPDATE products SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, id]);
  return getById(id);
}

function isReferencedByOrders(id) {
  return !!db.get('SELECT 1 FROM order_items WHERE product_id = ? LIMIT 1', [id]);
}

function hardDelete(id) {
  return db.run('DELETE FROM products WHERE id = ?', [id]).changes;
}

// ---------------------------------- Images ---------------------------------

function addImage(productId, url, fileName = null) {
  const { pos } = db.get('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM product_images WHERE product_id = ?', [productId]);
  const r = db.run('INSERT INTO product_images (product_id, url, file_name, position) VALUES (?, ?, ?, ?)', [productId, url, fileName, pos]);
  syncMainImage(productId);
  return r.lastInsertRowid;
}

function getImage(productId, imageId) {
  return db.get('SELECT * FROM product_images WHERE id = ? AND product_id = ?', [imageId, productId]);
}

function countImages(productId) {
  return db.get('SELECT COUNT(*) AS n FROM product_images WHERE product_id = ?', [productId]).n;
}

function removeImage(productId, imageId) {
  db.run('DELETE FROM product_images WHERE id = ? AND product_id = ?', [imageId, productId]);
  syncMainImage(productId);
}

/** L'image principale (image_url) est toujours la premiere de la galerie. */
function syncMainImage(productId) {
  const first = db.get('SELECT url FROM product_images WHERE product_id = ? ORDER BY position, id LIMIT 1', [productId]);
  db.run("UPDATE products SET image_url = ?, updated_at = datetime('now') WHERE id = ?", [first ? first.url : null, productId]);
}

// -------------------------------- Categories -------------------------------

function listCategories({ includeInactive = false } = {}) {
  return db.all(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.slug AND p.status = 'active') AS product_count
     FROM categories c ${includeInactive ? '' : 'WHERE c.active = 1'} ORDER BY c.position, c.name`
  );
}

function categoryExists(slug) {
  return !!db.get('SELECT 1 FROM categories WHERE slug = ? AND active = 1', [slug]);
}

module.exports = {
  seedIfEmpty, getAll, getByTitle, getByCategory, getPublicById, getById, listBySeller, adminList,
  create, update, setStatus, isReferencedByOrders, hardDelete,
  addImage, getImage, countImages, removeImage,
  listCategories, categoryExists, SEED_PRODUCTS: PRODUCTS
};
