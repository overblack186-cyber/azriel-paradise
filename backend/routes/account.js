/**
 * routes/account.js  (toutes les routes exigent une session valide)
 * ----------------------------------------------------------------------------
 *   PATCH  /api/account/profile        { name?, phone?, address?, city? }
 *   PATCH  /api/account/email          { email, password }
 *   POST   /api/account/password       { currentPassword, newPassword }
 *   GET    /api/account/preferences
 *   PUT    /api/account/preferences    { theme?, textSize?, reduceMotion?, navLabels?, notifOrders? }
 *   GET    /api/account/sessions       -> appareils connectes
 *   DELETE /api/account/sessions/:id   -> deconnecter un appareil
 *   DELETE /api/account/sessions       -> deconnecter tous les AUTRES appareils
 *   POST   /api/account/seller-request { shopName, shopDescription? }
 *   GET    /api/account/export         -> export JSON de mes donnees
 *   DELETE /api/account                { password }  -> suppression (anonymisation)
 *   GET    /api/account/notifications
 *   POST   /api/account/notifications/read
 *   DELETE /api/account/history        -> efface historique de recherche + produits vus
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const db = require('../db/database');
const userRepo = require('../db/repositories/userRepository');
const sessionRepo = require('../db/repositories/sessionRepository');
const favoriteRepo = require('../db/repositories/favoriteRepository');
const orderService = require('../services/orderService');
const { requireAuth } = require('../middleware/auth');
const { hashPassword, verifyPassword } = require('../lib/security');
const { v, validate, parseId, EMAIL_RE, PHONE_RE } = require('../lib/validate');
const { asyncHandler, HttpError, badRequest, conflict, notFound } = require('../lib/http');
const images = require('../services/images');
const securityEvents = require('../services/securityEvents');
const { listModes } = require('../services/shipping');
const { rateLimit } = require('../middleware/protection');
const { mePayload, publicPreferences, PASSWORD_RULE } = require('./auth');

router.use(requireAuth);

const sensitiveLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, key: (req) => `u${req.user.id}` });

async function checkPassword(user, password) {
  if (!password || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Mot de passe incorrect.', 'INVALID_PASSWORD', { password: 'Mot de passe incorrect.' });
  }
}

router.patch('/profile', (req, res) => {
  const data = validate(req.body, {
    firstName: v.string({ max: 60, optional: true }),
    lastName: v.string({ max: 60, optional: true }),
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide (8 à 20 chiffres).' }),
    preferredDelivery: v.string({ oneOf: listModes().map(m => m.id), optional: true })
  });
  const map = { firstName: 'first_name', lastName: 'last_name', phone: 'phone', preferredDelivery: 'preferred_delivery' };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== undefined) updates[col] = data[k];
    else if (req.body && req.body[k] === '') updates[col] = ''; // champ vide = effacer
  }
  const user = userRepo.updateProfile(req.user.id, updates);
  res.json({ ok: true, user: userRepo.toPublic(user) });
});

router.post('/avatar', images.uploadMiddleware, asyncHandler(async (req, res) => {
  const file = (req.files || [])[0];
  if (!file) throw badRequest('Aucune image reçue (champ "images").');
  const saved = await images.saveSquareImage(file.buffer, 320);
  const old = req.user.avatar_url;
  const user = userRepo.updateProfile(req.user.id, { avatar_url: saved.url });
  if (old) images.deleteFile(old.split('/').pop());
  res.json({ ok: true, user: userRepo.toPublic(user) });
}));

router.delete('/avatar', (req, res) => {
  const old = req.user.avatar_url;
  const user = userRepo.updateProfile(req.user.id, { avatar_url: '' });
  if (old) images.deleteFile(old.split('/').pop());
  res.json({ ok: true, user: userRepo.toPublic(user) });
});

// --------------------------- Carnet d'adresses ---------------------------

const addressSchema = {
  label: v.string({ min: 1, max: 40 }),
  recipient: v.string({ min: 2, max: 100 }),
  phone: v.string({ max: 20, pattern: PHONE_RE, label: 'Numéro invalide (8 à 20 chiffres).' }),
  line: v.string({ min: 3, max: 300 }),
  city: v.string({ min: 2, max: 100 }),
  isDefault: v.bool({ optional: true })
};

function listAddresses(userId) {
  return db.all('SELECT id, label, recipient, phone, line, city, is_default FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id', [userId])
    .map(a => ({ ...a, is_default: !!a.is_default }));
}

function setDefaultAddress(userId, addressId) {
  db.run('UPDATE addresses SET is_default = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE user_id = ?', [addressId, userId]);
}

router.get('/addresses', (req, res) => res.json({ ok: true, addresses: listAddresses(req.user.id) }));

router.post('/addresses', (req, res) => {
  const a = validate(req.body, addressSchema);
  const count = db.get('SELECT COUNT(*) AS n FROM addresses WHERE user_id = ?', [req.user.id]).n;
  if (count >= 10) throw conflict('10 adresses maximum.');
  const r = db.run('INSERT INTO addresses (user_id, label, recipient, phone, line, city) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, a.label, a.recipient, a.phone, a.line, a.city]);
  if (a.isDefault || count === 0) setDefaultAddress(req.user.id, r.lastInsertRowid);
  res.status(201).json({ ok: true, addresses: listAddresses(req.user.id) });
});

router.put('/addresses/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!db.get('SELECT 1 FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id])) throw notFound('Adresse introuvable.');
  const a = validate(req.body, addressSchema);
  db.run('UPDATE addresses SET label = ?, recipient = ?, phone = ?, line = ?, city = ? WHERE id = ? AND user_id = ?',
    [a.label, a.recipient, a.phone, a.line, a.city, id, req.user.id]);
  if (a.isDefault) setDefaultAddress(req.user.id, id);
  res.json({ ok: true, addresses: listAddresses(req.user.id) });
});

router.post('/addresses/:id/default', (req, res) => {
  const id = parseId(req.params.id);
  if (!db.get('SELECT 1 FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id])) throw notFound('Adresse introuvable.');
  setDefaultAddress(req.user.id, id);
  res.json({ ok: true, addresses: listAddresses(req.user.id) });
});

router.delete('/addresses/:id', (req, res) => {
  const id = parseId(req.params.id);
  const a = db.get('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
  if (!a) throw notFound('Adresse introuvable.');
  db.run('DELETE FROM addresses WHERE id = ?', [id]);
  if (a.is_default) {
    const next = db.get('SELECT id FROM addresses WHERE user_id = ? ORDER BY id LIMIT 1', [req.user.id]);
    if (next) setDefaultAddress(req.user.id, next.id);
  }
  res.json({ ok: true, addresses: listAddresses(req.user.id) });
});

// ----------------------- Securite : historique ----------------------------

router.get('/logins', (req, res) => {
  res.json({ ok: true, logins: securityEvents.history(req.user.id, 20).map(e => ({ ...e, success: !!e.success })) });
});

// ------------------------- Aide : signalements ----------------------------

router.post('/reports', rateLimit({ windowMs: 60 * 60 * 1000, max: 10, key: (r) => `u${r.user.id}` }), (req, res) => {
  const data = validate(req.body, {
    category: v.string({ oneOf: ['bug', 'order', 'payment', 'account', 'seller', 'other'] }),
    message: v.string({ min: 10, max: 2000 }),
    page: v.string({ max: 200, optional: true })
  });
  db.run('INSERT INTO reports (user_id, category, message, page) VALUES (?, ?, ?, ?)', [req.user.id, data.category, data.message, data.page || null]);
  res.status(201).json({ ok: true, message: 'Signalement envoyé. L’équipe vous répondra par notification.' });
});

router.get('/reports', (req, res) => {
  res.json({ ok: true, reports: db.all('SELECT id, category, message, status, admin_note, created_at, resolved_at FROM reports WHERE user_id = ? ORDER BY id DESC LIMIT 20', [req.user.id]) });
});

router.patch('/email', sensitiveLimiter, asyncHandler(async (req, res) => {
  const { email, password } = validate(req.body, {
    email: v.string({ max: 254, pattern: EMAIL_RE, label: 'Adresse e-mail invalide.', lower: true }),
    password: v.string({ max: 200, trim: false })
  });
  await checkPassword(req.user, password);
  if (userRepo.emailTaken(email, req.user.id)) {
    throw new HttpError(409, 'Adresse déjà utilisée.', 'ALREADY_EXISTS', { email: 'Un compte existe déjà avec cette adresse.' });
  }
  const user = userRepo.updateProfile(req.user.id, { email });
  require('../services/securityEvents').alert(req.user.id, 'Adresse e-mail modifiée', `Nouvelle adresse : ${email}.`);
  res.json({ ok: true, user: userRepo.toPublic(user) });
}));

router.post('/password', sensitiveLimiter, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = validate(req.body, {
    currentPassword: v.string({ max: 200, trim: false }),
    newPassword: PASSWORD_RULE
  });
  await checkPassword(req.user, currentPassword);
  userRepo.setPassword(req.user.id, await hashPassword(newPassword));
  const closed = sessionRepo.destroyAllForUser(req.user.id, req.session.id);
  require('../services/securityEvents').alert(req.user.id, 'Mot de passe modifié', closed ? `${closed} autre(s) appareil(s) déconnecté(s).` : null);
  res.json({ ok: true, message: 'Mot de passe modifié.', otherSessionsClosed: closed });
}));

router.get('/preferences', (req, res) => {
  res.json({ ok: true, preferences: publicPreferences(userRepo.getPreferences(req.user.id)) });
});

// Correspondance champ API -> colonne, et valeurs par defaut (bouton "Restaurer").
const PREF_FIELDS = {
  theme: ['theme', v.string({ oneOf: ['dark', 'light', 'system'], optional: true }), 'dark'],
  accent: ['accent', v.string({ oneOf: ['ocean', 'emerald', 'rose', 'purple', 'amber', 'pearl'], optional: true }), 'ocean'],
  textSize: ['text_size', v.string({ oneOf: ['normal', 'large', 'xlarge'], optional: true }), 'normal'],
  highContrast: ['high_contrast', v.bool({ optional: true }), false],
  reduceMotion: ['reduce_motion', v.string({ oneOf: ['system', 'on', 'off'], optional: true }), 'system'],
  navLabels: ['nav_labels', v.bool({ optional: true }), true],
  dateFormat: ['date_format', v.string({ oneOf: ['short', 'long'], optional: true }), 'short'],
  timezone: ['timezone', v.string({ oneOf: ['Africa/Abidjan', 'Africa/Dakar', 'Africa/Lagos', 'Europe/Paris', 'UTC'], optional: true }), 'Africa/Abidjan'],
  notifOrders: ['notif_orders', v.bool({ optional: true }), true],
  notifSeller: ['notif_seller', v.bool({ optional: true }), true],
  notifFavorites: ['notif_favorites', v.bool({ optional: true }), true],
  notifPromos: ['notif_promos', v.bool({ optional: true }), false],
  personalization: ['personalization', v.bool({ optional: true }), true]
};

router.put('/preferences', (req, res) => {
  const schema = Object.fromEntries(Object.entries(PREF_FIELDS).map(([k, [, rule]]) => [k, rule]));
  const data = validate(req.body, schema);
  const updates = {};
  for (const [k, [col]] of Object.entries(PREF_FIELDS)) if (data[k] !== undefined) updates[col] = data[k];
  const prefs = userRepo.updatePreferences(req.user.id, updates);
  res.json({ ok: true, preferences: publicPreferences(prefs) });
});

/** Restaure l'apparence et l'accessibilite par defaut (ne touche ni aux notifications ni aux consentements). */
router.post('/preferences/reset-display', (req, res) => {
  const updates = {};
  for (const k of ['theme', 'accent', 'textSize', 'highContrast', 'reduceMotion', 'navLabels', 'dateFormat', 'timezone']) {
    const [col, , def] = PREF_FIELDS[k];
    updates[col] = def;
  }
  res.json({ ok: true, preferences: publicPreferences(userRepo.updatePreferences(req.user.id, updates)) });
});

router.get('/sessions', (req, res) => {
  const sessions = sessionRepo.listForUser(req.user.id).map(s => ({
    id: s.id,
    userAgent: s.user_agent,
    ip: s.ip,
    createdAt: s.created_at,
    lastSeenAt: s.last_seen_at,
    current: s.id === req.session.id
  }));
  res.json({ ok: true, sessions });
});

router.delete('/sessions/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.session.id) throw conflict('Utilisez « Se déconnecter » pour fermer la session actuelle.');
  if (!sessionRepo.destroy(req.user.id, id)) throw notFound('Session introuvable.');
  res.json({ ok: true });
});

router.delete('/sessions', (req, res) => {
  const closed = sessionRepo.destroyAllForUser(req.user.id, req.session.id);
  res.json({ ok: true, closed });
});

router.post('/seller-request', (req, res) => {
  const data = validate(req.body, {
    shopName: v.string({ min: 2, max: 80 }),
    shopDescription: v.string({ max: 1000, optional: true })
  });
  const u = req.user;
  if (u.role === 'admin') throw conflict('Un compte administrateur ne peut pas devenir vendeur.');
  if (u.seller_status === 'approved') throw conflict('Votre espace vendeur est déjà actif.');
  if (u.seller_status === 'pending') throw conflict('Votre demande est déjà en cours d’examen.');
  if (u.seller_status === 'revoked') throw conflict('Vos droits vendeur ont été retirés. Contactez l’administration.');
  // La demande passe en "pending" : SEUL un administrateur peut l'approuver.
  const user = userRepo.setSellerStatus(u.id, 'pending', { shopName: data.shopName, shopDescription: data.shopDescription });
  res.json({ ok: true, user: userRepo.toPublic(user), message: 'Demande envoyée. Un administrateur va l’examiner.' });
});

router.get('/export', (req, res) => {
  const id = req.user.id;
  const data = {
    exportedAt: new Date().toISOString(),
    account: userRepo.toPublic(req.user),
    preferences: publicPreferences(userRepo.getPreferences(id)),
    favorites: favoriteRepo.list(id),
    addresses: listAddresses(id),
    logins: securityEvents.history(id, 50),
    orders: orderService.listForUser(id).map(o => orderService.getOrder(o.id)),
    searches: db.all('SELECT query, created_at FROM search_history WHERE user_id = ? ORDER BY id DESC', [id]),
    viewedProducts: db.all('SELECT product_title, viewed_at FROM viewed_products WHERE user_id = ? ORDER BY id DESC', [id])
  };
  res.set('Content-Disposition', `attachment; filename="azriel-paradise-mes-donnees-${id}.json"`);
  res.json(data);
});

router.delete('/', sensitiveLimiter, asyncHandler(async (req, res) => {
  const { password } = validate(req.body, { password: v.string({ max: 200, trim: false }) });
  await checkPassword(req.user, password);
  if (req.user.role === 'admin') throw conflict('Un compte administrateur ne peut pas être supprimé depuis l’interface.');
  userRepo.anonymize(req.user.id);
  res.append('Set-Cookie', 'ap_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true, message: 'Votre compte a été supprimé.' });
}));

router.get('/notifications', (req, res) => {
  const notifications = db.all(
    'SELECT id, type, title, body, link, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
    [req.user.id]
  );
  res.json({ ok: true, notifications, unread: notifications.filter(n => !n.read_at).length });
});

router.post('/notifications/read', (req, res) => {
  db.run("UPDATE notifications SET read_at = datetime('now') WHERE user_id = ? AND read_at IS NULL", [req.user.id]);
  res.json({ ok: true });
});

router.delete('/history', (req, res) => {
  db.run('DELETE FROM search_history WHERE user_id = ?', [req.user.id]);
  db.run('DELETE FROM viewed_products WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
});

router.get('/', (req, res) => res.json({ ok: true, ...mePayload(req.user) }));

module.exports = router;
