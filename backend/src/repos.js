// Acces aux donnees : profils, preferences, produits.
// Toutes les requetes sont parametrees ($1, $2...) : aucune concatenation de
// valeurs fournies par l'utilisateur dans le SQL.

// ------------------------------------------------------------------ Profils
export function toPublicUser(u) {
  if (!u) return null;
  return {
    id: u.id, username: u.username, email: u.email, phone: u.phone, name: u.name,
    firstName: u.first_name || null, lastName: u.last_name || null, avatarUrl: u.avatar_url || null,
    role: u.role, status: u.status, statusReason: u.status_reason || null, suspendedUntil: u.suspended_until || null,
    sellerStatus: u.seller_status, shopName: u.shop_name || null, shopDescription: u.shop_description || null,
    shopPhone: u.shop_phone || null, shopEmail: u.shop_email || null, shopLogoUrl: u.shop_logo_url || null,
    shopClosed: !!u.shop_closed, shopVerified: !!u.shop_verified, shopPreparationDays: u.shop_preparation_days ?? null,
    preferredDelivery: u.preferred_delivery || null, lastLoginAt: u.last_login_at || null, createdAt: u.created_at
  };
}

export async function getProfile(db, id) {
  const [u] = await db.query('select * from profiles where id = $1', [id]);
  return u;
}

export async function findByIdentifier(db, identifier) {
  const id = String(identifier || '').trim().toLowerCase();
  if (!id) return undefined;
  const [u] = await db.query('select * from profiles where lower(username) = $1 or lower(email) = $1 limit 1', [id]);
  return u;
}

const PROFILE_COLUMNS = ['first_name', 'last_name', 'avatar_url', 'phone', 'email', 'preferred_delivery', 'shop_name',
  'shop_description', 'shop_phone', 'shop_email', 'shop_logo_url', 'shop_closed', 'shop_preparation_days', 'shop_verified',
  'role', 'seller_status', 'status', 'status_reason', 'suspended_until'];

/** Met a jour les colonnes autorisees (liste blanche). Une chaine vide efface la valeur. */
export async function updateProfile(db, id, fields) {
  const sets = [];
  const params = [];
  for (const key of PROFILE_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      params.push(fields[key] === '' ? null : fields[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (sets.length) {
    params.push(id);
    await db.query(`update profiles set ${sets.join(', ')}, updated_at = now() where id = $${params.length}`, params);
  }
  if ('first_name' in fields || 'last_name' in fields) {
    await db.query("update profiles set name = nullif(trim(coalesce(first_name, '') || ' ' || coalesce(last_name, '')), '') where id = $1", [id]);
  }
  return getProfile(db, id);
}

// ------------------------------------------------------------ Preferences
export function publicPreferences(p) {
  if (!p) return null;
  return {
    theme: p.theme, accent: p.accent, textSize: p.text_size, highContrast: !!p.high_contrast, reduceMotion: p.reduce_motion,
    navLabels: !!p.nav_labels, dateFormat: p.date_format, timezone: p.timezone, notifOrders: !!p.notif_orders,
    notifSeller: !!p.notif_seller, notifFavorites: !!p.notif_favorites, notifPromos: !!p.notif_promos,
    marketingConsentAt: p.marketing_consent_at || null, personalization: !!p.personalization
  };
}

export async function getPreferences(db, userId) {
  await db.query('insert into user_preferences (user_id) values ($1) on conflict do nothing', [userId]);
  const [p] = await db.query('select * from user_preferences where user_id = $1', [userId]);
  return p;
}

export const PREF_COLUMNS = ['theme', 'accent', 'text_size', 'high_contrast', 'reduce_motion', 'nav_labels', 'date_format',
  'timezone', 'notif_orders', 'notif_seller', 'notif_favorites', 'notif_promos', 'personalization'];

export async function updatePreferences(db, userId, updates) {
  const current = await getPreferences(db, userId);
  const sets = [];
  const params = [];
  for (const key of PREF_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(updates, key)) { params.push(updates[key]); sets.push(`${key} = $${params.length}`); }
  }
  if ('notif_promos' in updates) {
    // Horodatage du consentement marketing (preuve), efface au retrait.
    params.push(updates.notif_promos ? (current.marketing_consent_at || new Date()) : null);
    sets.push(`marketing_consent_at = $${params.length}`);
  }
  if (sets.length) {
    params.push(userId);
    await db.query(`update user_preferences set ${sets.join(', ')}, updated_at = now() where user_id = $${params.length}`, params);
  }
  return getPreferences(db, userId);
}

export async function favoriteIds(db, userId) {
  return (await db.query('select product_id from favorites where user_id = $1 order by id desc', [userId])).map(r => r.product_id);
}

// ---------------------------------------------------------------- Produits
// Visible publiquement : publie ET (produit de la plateforme OU vendeur actif, approuve, boutique ouverte).
export const PUBLIC_FILTER = `p.status = 'active' and (p.seller_id is null or exists (
  select 1 from profiles s where s.id = p.seller_id and s.status = 'active' and s.role in ('seller', 'admin') and s.seller_status = 'approved' and not s.shop_closed))`;

const SELECT = `select p.*, u.shop_name as seller_shop, u.username as seller_username, u.shop_verified as seller_verified
  from products p left join profiles u on u.id = p.seller_id`;

export async function withImages(db, rows) {
  if (!rows.length) return [];
  const ids = rows.map(r => r.id);
  const imgs = await db.query(
    // Tableau transmis sous forme litterale '{1,2,3}' : identique avec tous les pilotes PostgreSQL.
    `select id, product_id, url from product_images where product_id = any($1::int[]) order by position, id`, [`{${ids.join(',')}}`]
  );
  const map = {};
  imgs.forEach(i => { (map[i.product_id] = map[i.product_id] || []).push({ id: i.id, url: i.url }); });
  return rows.map(r => {
    const { seller_shop, seller_username, seller_verified, ...p } = r;
    return {
      ...p,
      is_promo: p.is_promo ? 1 : 0,
      in_stock: p.stock > 0 ? 1 : 0,
      images: map[r.id] || (r.image_url ? [{ id: null, url: r.image_url }] : []),
      seller: r.seller_id ? { id: r.seller_id, shopName: seller_shop || seller_username, verified: !!seller_verified } : null
    };
  });
}

export const publicProducts = async (db, extra = '', params = []) =>
  withImages(db, await db.query(`${SELECT} where ${PUBLIC_FILTER} ${extra} order by p.id`, params));

export async function publicProduct(db, id) {
  return (await withImages(db, await db.query(`${SELECT} where ${PUBLIC_FILTER} and p.id = $1`, [id])))[0];
}

export async function productById(db, id) {
  return (await withImages(db, await db.query(`${SELECT} where p.id = $1`, [id])))[0];
}

export async function productsBySeller(db, sellerId) {
  return withImages(db, await db.query(`${SELECT} where p.seller_id = $1 and p.status <> 'removed' order by p.id desc`, [sellerId]));
}

export const PRODUCT_COLUMNS = ['title', 'category', 'subcategory', 'brand', 'price', 'old_price', 'is_promo', 'stock',
  'description', 'image_url', 'weight', 'length', 'width', 'height', 'status'];

export async function createProduct(db, data, sellerId = null, vendor = 'Asriel Paradise') {
  const [r] = await db.query(
    `insert into products (title, category, subcategory, brand, vendor, price, old_price, is_promo, stock, description,
       image_url, weight, length, width, height, status, seller_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) returning id`,
    [data.title, data.category, data.subcategory || 'ordinary', data.brand || null, vendor, data.price, data.old_price ?? null,
      !!data.is_promo, data.stock ?? 0, data.description || null, data.image_url || null, data.weight || 0, data.length || 0,
      data.width || 0, data.height || 0, data.status || 'active', sellerId]
  );
  if (data.image_url) await db.query('insert into product_images (product_id, url, position) values ($1, $2, 0)', [r.id, data.image_url]);
  return productById(db, r.id);
}

export async function updateProduct(db, id, data) {
  const sets = [];
  const params = [];
  for (const key of PRODUCT_COLUMNS) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      params.push(key === 'is_promo' ? !!data[key] : data[key]);
      sets.push(`${key} = $${params.length}`);
    }
  }
  if (sets.length) {
    params.push(id);
    await db.query(`update products set ${sets.join(', ')}, updated_at = now() where id = $${params.length}`, params);
  }
  if (Object.prototype.hasOwnProperty.call(data, 'image_url') && data.image_url) {
    const [has] = await db.query('select 1 from product_images where product_id = $1 and url = $2', [id, data.image_url]);
    if (!has) {
      await db.query('insert into product_images (product_id, url, position) values ($1, $2, -1)', [id, data.image_url]);
    }
  }
  return productById(db, id);
}

/** L'image principale (image_url) est toujours la premiere de la galerie. */
export async function syncMainImage(db, productId) {
  const [first] = await db.query('select url from product_images where product_id = $1 order by position, id limit 1', [productId]);
  await db.query('update products set image_url = $1, updated_at = now() where id = $2', [first ? first.url : null, productId]);
}

export async function categoryExists(db, slug) {
  const [r] = await db.query('select 1 from categories where slug = $1 and active', [slug]);
  return !!r;
}

export async function listCategories(db, { includeInactive = false } = {}) {
  return db.query(
    `select c.*, (select count(*)::int from products p where p.category = c.slug and p.status = 'active') as product_count
     from categories c ${includeInactive ? '' : 'where c.active'} order by c.position, c.name`
  );
}
