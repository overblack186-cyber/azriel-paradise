/**
 * db/repositories/userRepository.js
 * ----------------------------------------------------------------------------
 * Toutes les requetes SQL liees aux utilisateurs et a leurs preferences.
 * Les routes et le module ai/ ne font jamais de SQL directement : ils
 * appellent ces fonctions. Cela garde le SQL a un seul endroit par domaine.
 *
 * Deux notions distinctes :
 *   - role       : AUTORISATION ('buyer' | 'seller' | 'admin'). Ne change que
 *                  par une action serveur controlee (validation admin, script
 *                  create-admin). Jamais depuis les donnees du navigateur.
 *   - ai_persona : simple "casquette" utilisee par l'assistant IA pour adapter
 *                  son ton. Sans aucun effet sur les droits.
 * ----------------------------------------------------------------------------
 */

const db = require('../database');

/** Champs exposables d'un utilisateur (jamais password_hash ni compteurs internes). */
const PUBLIC_FIELDS = `id, username, email, phone, name, first_name, last_name, avatar_url, role, status,
  status_reason, suspended_until, seller_status, shop_name, shop_description, shop_phone, shop_email,
  shop_logo_url, shop_closed, shop_preparation_days, preferred_delivery, address, city, last_login_at, created_at`;

function toPublic(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    phone: user.phone,
    name: user.name,
    firstName: user.first_name || null,
    lastName: user.last_name || null,
    avatarUrl: user.avatar_url || null,
    role: user.role,
    status: user.status,
    statusReason: user.status_reason || null,
    suspendedUntil: user.suspended_until || null,
    sellerStatus: user.seller_status,
    shopName: user.shop_name || null,
    shopDescription: user.shop_description || null,
    shopPhone: user.shop_phone || null,
    shopEmail: user.shop_email || null,
    shopLogoUrl: user.shop_logo_url || null,
    shopClosed: !!user.shop_closed,
    shopPreparationDays: user.shop_preparation_days ?? null,
    preferredDelivery: user.preferred_delivery || null,
    address: user.address || null,
    city: user.city || null,
    lastLoginAt: user.last_login_at || null,
    createdAt: user.created_at
  };
}

function getById(userId) {
  return db.get('SELECT * FROM users WHERE id = ?', [userId]);
}

/** Recherche par nom d'utilisateur OU e-mail (insensible a la casse). */
function findByIdentifier(identifier) {
  const id = String(identifier || '').trim();
  if (!id) return undefined;
  return db.get(
    "SELECT * FROM users WHERE (username = ? OR email = ?) AND status != 'deleted'",
    [id, id.toLowerCase()]
  );
}

function usernameTaken(username, exceptId = 0) {
  return !!db.get('SELECT 1 FROM users WHERE username = ? AND id != ?', [username, exceptId]);
}

function emailTaken(email, exceptId = 0) {
  return !!db.get('SELECT 1 FROM users WHERE email = ? AND id != ?', [String(email).toLowerCase(), exceptId]);
}

function create({ username, email, passwordHash, name = null, phone = null, role = 'buyer' }) {
  const result = db.run(
    `INSERT INTO users (username, email, password_hash, name, phone, role)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [username, email.toLowerCase(), passwordHash, name, phone, role]
  );
  db.run('INSERT OR IGNORE INTO user_preferences (user_id, notif_promos) VALUES (?, 0)', [result.lastInsertRowid]);
  return getById(result.lastInsertRowid);
}

function recordLoginFailure(userId, maxAttempts, lockMinutes) {
  db.run('UPDATE users SET failed_logins = failed_logins + 1 WHERE id = ?', [userId]);
  const u = getById(userId);
  if (u.failed_logins >= maxAttempts) {
    db.run(
      `UPDATE users SET locked_until = datetime('now', ?), failed_logins = 0 WHERE id = ?`,
      [`+${lockMinutes} minutes`, userId]
    );
  }
}

function recordLoginSuccess(userId) {
  db.run(
    "UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = datetime('now') WHERE id = ?",
    [userId]
  );
}

function isLocked(user) {
  if (!user.locked_until) return false;
  const row = db.get("SELECT datetime('now') < ? AS locked", [user.locked_until]);
  return !!row.locked;
}

function setPassword(userId, passwordHash) {
  db.run(
    "UPDATE users SET password_hash = ?, failed_logins = 0, locked_until = NULL, updated_at = datetime('now') WHERE id = ?",
    [passwordHash, userId]
  );
}

function updateProfile(userId, fields) {
  const allowed = ['name', 'first_name', 'last_name', 'avatar_url', 'phone', 'address', 'city', 'email',
    'preferred_delivery', 'shop_name', 'shop_description', 'shop_phone', 'shop_email', 'shop_logo_url',
    'shop_closed', 'shop_preparation_days'];
  const sets = [];
  const params = [];
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      sets.push(`${key} = ?`);
      params.push(fields[key] === '' ? null : fields[key]);
    }
  }
  if (!sets.length) return getById(userId);
  sets.push("updated_at = datetime('now')");
  db.run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...params, userId]);
  // Nom complet tenu a jour a partir du prenom et du nom.
  if ('first_name' in fields || 'last_name' in fields) {
    db.run("UPDATE users SET name = NULLIF(TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), '') WHERE id = ?", [userId]);
  }
  return getById(userId);
}

/** Casquette IA (acheteur/vendeur) : n'a AUCUN effet sur les autorisations. */
function setPersona(userId, persona) {
  if (!['buyer', 'seller', 'both'].includes(persona)) {
    throw new Error("persona invalide : doit etre 'buyer', 'seller' ou 'both'.");
  }
  db.run('UPDATE users SET ai_persona = ? WHERE id = ?', [persona, userId]);
  return getById(userId);
}

/** Alias conserve pour le code IA existant (ancien nom). */
const setRole = setPersona;

// --------------------------------------------------------------------------
// Operations reservees au serveur (appelees uniquement apres controle des
// droits dans les routes admin / vendeur).
// --------------------------------------------------------------------------

function setAuthorizationRole(userId, role) {
  if (!['buyer', 'seller', 'admin'].includes(role)) throw new Error('role invalide');
  db.run("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?", [role, userId]);
  return getById(userId);
}

function setSellerStatus(userId, sellerStatus, { shopName, shopDescription } = {}) {
  db.run(
    `UPDATE users SET seller_status = ?,
       shop_name = COALESCE(?, shop_name), shop_description = COALESCE(?, shop_description),
       updated_at = datetime('now') WHERE id = ?`,
    [sellerStatus, shopName ?? null, shopDescription ?? null, userId]
  );
  return getById(userId);
}

function setStatus(userId, status, { reason = null, until = null } = {}) {
  db.run(
    "UPDATE users SET status = ?, status_reason = ?, suspended_until = ?, updated_at = datetime('now') WHERE id = ?",
    [status, reason, until, userId]
  );
  return getById(userId);
}

/**
 * Suppression d'un compte = anonymisation. Les commandes sont conservees
 * (obligations comptables) mais ne sont plus rattachees a des donnees
 * personnelles. Les donnees propres au compte (sessions, panier, favoris,
 * historique, notifications) sont effacees, les produits du vendeur retires.
 */
function anonymize(userId) {
  db.transaction(() => {
    db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    db.run('DELETE FROM password_resets WHERE user_id = ?', [userId]);
    db.run('DELETE FROM cart_items WHERE user_id = ?', [userId]);
    db.run('DELETE FROM favorites WHERE user_id = ?', [userId]);
    db.run('DELETE FROM notifications WHERE user_id = ?', [userId]);
    db.run('DELETE FROM search_history WHERE user_id = ?', [userId]);
    db.run('DELETE FROM viewed_products WHERE user_id = ?', [userId]);
    db.run('DELETE FROM addresses WHERE user_id = ?', [userId]);
    db.run('DELETE FROM login_events WHERE user_id = ?', [userId]);
    db.run("UPDATE products SET status = 'removed', updated_at = datetime('now') WHERE seller_id = ?", [userId]);
    db.run(
      `UPDATE users SET username = ?, email = NULL, phone = NULL, phone_key = NULL, name = 'Compte supprimé',
         password_hash = NULL, address = NULL, city = NULL, shop_name = NULL, shop_description = NULL,
         first_name = NULL, last_name = NULL, avatar_url = NULL, shop_phone = NULL, shop_email = NULL,
         shop_logo_url = NULL, preferred_delivery = NULL,
         status = 'deleted', status_reason = NULL, suspended_until = NULL, role = 'buyer',
         seller_status = 'none', updated_at = datetime('now')
       WHERE id = ?`,
      [`supprime_${userId}`, userId]
    );
    db.run(
      "UPDATE orders SET customer_name = 'Client supprimé', customer_phone = '-', delivery_address = NULL WHERE user_id = ?",
      [userId]
    );
  });
}

/** Liste paginee pour l'administration, avec recherche et filtres. */
function search({ q = '', role, status, sellerStatus, limit = 50, offset = 0 }) {
  const where = ["status != 'deleted'"];
  const params = [];
  if (q) {
    where.push('(username LIKE ? OR email LIKE ? OR name LIKE ? OR phone LIKE ?)');
    const like = `%${q.replace(/[%_]/g, m => '\\' + m)}%`;
    params.push(like, like, like, like);
  }
  if (role) { where.push('role = ?'); params.push(role); }
  if (status) { where.push('status = ?'); params.push(status); }
  if (sellerStatus) { where.push('seller_status = ?'); params.push(sellerStatus); }
  const clause = where.join(' AND ').replace(/LIKE \?/g, "LIKE ? ESCAPE '\\'");
  const rows = db.all(
    `SELECT ${PUBLIC_FIELDS},
       (SELECT COUNT(*) FROM orders o WHERE o.user_id = users.id) AS order_count,
       (SELECT COUNT(*) FROM products p WHERE p.seller_id = users.id AND p.status != 'removed') AS product_count
     FROM users WHERE ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const { total } = db.get(`SELECT COUNT(*) AS total FROM users WHERE ${clause}`, params);
  return {
    total,
    users: rows.map(r => ({ ...toPublic(r), orderCount: r.order_count, productCount: r.product_count }))
  };
}

// --------------------------------------------------------------------------
// Preferences
// --------------------------------------------------------------------------

function getPreferences(userId) {
  db.run('INSERT OR IGNORE INTO user_preferences (user_id, notif_promos) VALUES (?, 0)', [userId]);
  const prefs = db.get('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
  if (!prefs) return null;
  return { ...prefs, favorite_brands: JSON.parse(prefs.favorite_brands || '[]') };
}

function updatePreferences(userId, updates) {
  const current = getPreferences(userId);
  if (!current) return null;
  const merged = { ...current, ...updates };
  db.run(
    `UPDATE user_preferences SET
       theme = ?, language = ?, currency = ?,
       notif_promos = ?, notif_new_products = ?, notif_orders = ?,
       favorite_brands = ?, text_size = ?, reduce_motion = ?, nav_labels = ?,
       accent = ?, high_contrast = ?, date_format = ?, timezone = ?, notif_seller = ?,
       notif_favorites = ?, personalization = ?, marketing_consent_at = ?,
       updated_at = datetime('now')
     WHERE user_id = ?`,
    [
      merged.theme, merged.language, merged.currency,
      merged.notif_promos ? 1 : 0, merged.notif_new_products ? 1 : 0, merged.notif_orders ? 1 : 0,
      JSON.stringify(merged.favorite_brands || []),
      merged.text_size, merged.reduce_motion, merged.nav_labels ? 1 : 0,
      merged.accent, merged.high_contrast ? 1 : 0, merged.date_format, merged.timezone,
      merged.notif_seller ? 1 : 0, merged.notif_favorites ? 1 : 0, merged.personalization ? 1 : 0,
      // Horodatage du consentement marketing (preuve), efface au retrait.
      merged.notif_promos ? (current.marketing_consent_at || new Date().toISOString()) : null,
      userId
    ]
  );
  return getPreferences(userId);
}

module.exports = {
  toPublic, getById, findByIdentifier, usernameTaken, emailTaken, create,
  recordLoginFailure, recordLoginSuccess, isLocked, setPassword, updateProfile,
  setPersona, setRole, setAuthorizationRole, setSellerStatus, setStatus, anonymize, search,
  getPreferences, updatePreferences
};
