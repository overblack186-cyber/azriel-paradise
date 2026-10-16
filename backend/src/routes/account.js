// /api/account : toutes les routes exigent une session valide.
import { Hono } from 'hono';
import { v, validate, parseId, parseUuid, EMAIL_RE, PHONE_RE } from '../lib/validate.js';
import { HttpError, badRequest, conflict, notFound, readJson } from '../lib/http.js';
import { AuthError } from '../services/supabase.js';
import { requireAuth, clearSessionCookies, rateLimit } from '../middleware.js';
import { toPublicUser, updateProfile, getPreferences, updatePreferences, publicPreferences } from '../repos.js';
import { securityAlert } from '../services/audit.js';
import { listModes } from '../services/shipping.js';
import { readImages, randomName } from '../services/images.js';
import { listForUser, getOrder } from '../services/orders.js';
import { mePayload, PASSWORD_RULE } from './auth.js';

export const account = new Hono();
account.use('*', requireAuth);

const sensitive = rateLimit({ windowMs: 900_000, max: 10, key: (c) => `u${c.get('user').id}` });

/** Verifie le mot de passe actuel aupres de Supabase, puis ferme la session de verification creee. */
async function checkPassword(c, password) {
  const supa = c.get('auth')();
  const user = c.get('user');
  try {
    const { session } = await supa.signIn(user.email, password || '');
    const claims = await supa.verify(session.accessToken);
    if (claims && claims.session_id) await c.get('db').query('delete from auth.sessions where id = $1', [claims.session_id]);
  } catch (e) {
    if (e instanceof AuthError) throw new HttpError(401, 'Mot de passe incorrect.', 'INVALID_PASSWORD', { password: 'Mot de passe incorrect.' });
    throw e;
  }
}

account.get('/', async (c) => c.json({ ok: true, ...(await mePayload(c.get('db'), c.get('user'))) }));

account.patch('/profile', async (c) => {
  const body = await readJson(c);
  const data = validate(body, {
    firstName: v.string({ max: 60, optional: true }),
    lastName: v.string({ max: 60, optional: true }),
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide (8 à 20 chiffres).' }),
    preferredDelivery: v.string({ oneOf: listModes().map(m => m.id), optional: true })
  });
  const map = { firstName: 'first_name', lastName: 'last_name', phone: 'phone', preferredDelivery: 'preferred_delivery' };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== undefined) updates[col] = data[k];
    else if (body[k] === '') updates[col] = '';
  }
  const user = await updateProfile(c.get('db'), c.get('user').id, updates);
  return c.json({ ok: true, user: toPublicUser(user) });
});

account.patch('/email', sensitive, async (c) => {
  const db = c.get('db');
  const { email, password } = validate(await readJson(c), {
    email: v.string({ max: 254, pattern: EMAIL_RE, label: 'Adresse e-mail invalide.', lower: true }),
    password: v.string({ max: 200, trim: false })
  });
  await checkPassword(c, password);
  const [taken] = await db.query('select 1 from profiles where lower(email) = $1 and id <> $2', [email, c.get('user').id]);
  if (taken) throw new HttpError(409, 'Adresse déjà utilisée.', 'ALREADY_EXISTS', { email: 'Un compte existe déjà avec cette adresse.' });
  try { await c.get('auth')().updateUser(c.get('user').id, { email, email_confirm: true }); } catch (e) {
    if (e instanceof AuthError) throw new HttpError(409, 'Adresse refusée par le service d’authentification.', 'EMAIL_REJECTED', { email: 'Adresse refusée.' });
    throw e;
  }
  const user = await updateProfile(db, c.get('user').id, { email });
  await securityAlert(db, user.id, 'Adresse e-mail modifiée', `Nouvelle adresse : ${email}.`);
  return c.json({ ok: true, user: toPublicUser(user) });
});

account.post('/password', sensitive, async (c) => {
  const db = c.get('db');
  const { currentPassword, newPassword } = validate(await readJson(c), {
    currentPassword: v.string({ max: 200, trim: false }),
    newPassword: PASSWORD_RULE
  });
  await checkPassword(c, currentPassword);
  try { await c.get('auth')().updateUser(c.get('user').id, { password: newPassword }); } catch (e) {
    if (e instanceof AuthError) throw badRequest('Mot de passe refusé.', { newPassword: 'Choisissez un mot de passe plus solide.' });
    throw e;
  }
  const closed = await db.query('delete from auth.sessions where user_id = $1 and id <> $2 returning id', [c.get('user').id, c.get('sessionId')]);
  await securityAlert(db, c.get('user').id, 'Mot de passe modifié', closed.length ? `${closed.length} autre(s) appareil(s) déconnecté(s).` : null);
  return c.json({ ok: true, message: 'Mot de passe modifié.', otherSessionsClosed: closed.length });
});

// ------------------------------------------------------------ Preferences
const PREFS = {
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

account.get('/preferences', async (c) => c.json({ ok: true, preferences: publicPreferences(await getPreferences(c.get('db'), c.get('user').id)) }));

account.put('/preferences', async (c) => {
  const data = validate(await readJson(c), Object.fromEntries(Object.entries(PREFS).map(([k, [, r]]) => [k, r])));
  const updates = {};
  for (const [k, [col]] of Object.entries(PREFS)) if (data[k] !== undefined) updates[col] = data[k];
  return c.json({ ok: true, preferences: publicPreferences(await updatePreferences(c.get('db'), c.get('user').id, updates)) });
});

account.post('/preferences/reset-display', async (c) => {
  const updates = {};
  for (const k of ['theme', 'accent', 'textSize', 'highContrast', 'reduceMotion', 'navLabels', 'dateFormat', 'timezone']) updates[PREFS[k][0]] = PREFS[k][2];
  return c.json({ ok: true, preferences: publicPreferences(await updatePreferences(c.get('db'), c.get('user').id, updates)) });
});

// ---------------------------------------------------------------- Sessions
account.get('/sessions', async (c) => {
  const rows = await c.get('db').query(
    `select id::text as id, user_agent, ip::text as ip, created_at, coalesce(updated_at, created_at) as last_seen_at
     from auth.sessions where user_id = $1 order by coalesce(updated_at, created_at) desc`, [c.get('user').id]
  );
  return c.json({ ok: true, sessions: rows.map(s => ({ id: s.id, userAgent: s.user_agent, ip: s.ip, createdAt: s.created_at, lastSeenAt: s.last_seen_at, current: s.id === c.get('sessionId') })) });
});

account.delete('/sessions/:id', async (c) => {
  const id = parseUuid(c.req.param('id'));
  if (id === c.get('sessionId')) throw conflict('Utilisez « Se déconnecter » pour fermer la session actuelle.');
  const r = await c.get('db').query('delete from auth.sessions where id = $1 and user_id = $2 returning id', [id, c.get('user').id]);
  if (!r.length) throw notFound('Session introuvable.');
  return c.json({ ok: true });
});

account.delete('/sessions', async (c) => {
  const r = await c.get('db').query('delete from auth.sessions where user_id = $1 and id <> $2 returning id', [c.get('user').id, c.get('sessionId')]);
  return c.json({ ok: true, closed: r.length });
});

account.get('/logins', async (c) => {
  const rows = await c.get('db').query('select id, success, reason, ip, user_agent, created_at from login_events where user_id = $1 order by id desc limit 20', [c.get('user').id]);
  return c.json({ ok: true, logins: rows });
});

// ------------------------------------------------------------------ Avatar
account.post('/avatar', async (c) => {
  const [img] = await readImages(c, 1);
  const supa = c.get('auth')();
  const url = await supa.upload(randomName(`avatars/${c.get('user').id}`, img.ext), img.bytes, img.type);
  const old = c.get('user').avatar_url;
  const user = await updateProfile(c.get('db'), c.get('user').id, { avatar_url: url });
  const oldPath = supa.pathFromUrl(old);
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});

account.delete('/avatar', async (c) => {
  const supa = c.get('auth')();
  const oldPath = supa.pathFromUrl(c.get('user').avatar_url);
  const user = await updateProfile(c.get('db'), c.get('user').id, { avatar_url: '' });
  if (oldPath) await supa.remove(oldPath);
  return c.json({ ok: true, user: toPublicUser(user) });
});

// --------------------------------------------------------------- Adresses
const addressSchema = {
  label: v.string({ min: 1, max: 40 }),
  recipient: v.string({ min: 2, max: 100 }),
  phone: v.string({ max: 20, pattern: PHONE_RE, label: 'Numéro invalide (8 à 20 chiffres).' }),
  line: v.string({ min: 3, max: 300 }),
  city: v.string({ min: 2, max: 100 }),
  isDefault: v.bool({ optional: true })
};
const listAddresses = (db, uid) => db.query('select id, label, recipient, phone, line, city, is_default from addresses where user_id = $1 order by is_default desc, id', [uid]);
const setDefault = (db, uid, id) => db.query('update addresses set is_default = (id = $1) where user_id = $2', [id, uid]);
async function ownAddress(c) {
  const id = parseId(c.req.param('id'));
  const [a] = await c.get('db').query('select * from addresses where id = $1 and user_id = $2', [id, c.get('user').id]);
  if (!a) throw notFound('Adresse introuvable.');
  return a;
}

account.get('/addresses', async (c) => c.json({ ok: true, addresses: await listAddresses(c.get('db'), c.get('user').id) }));

account.post('/addresses', async (c) => {
  const db = c.get('db');
  const uid = c.get('user').id;
  const a = validate(await readJson(c), addressSchema);
  const [{ n }] = await db.query('select count(*)::int as n from addresses where user_id = $1', [uid]);
  if (n >= 10) throw conflict('10 adresses maximum.');
  const [r] = await db.query('insert into addresses (user_id, label, recipient, phone, line, city) values ($1, $2, $3, $4, $5, $6) returning id',
    [uid, a.label, a.recipient, a.phone, a.line, a.city]);
  if (a.isDefault || n === 0) await setDefault(db, uid, r.id);
  return c.json({ ok: true, addresses: await listAddresses(db, uid) }, 201);
});

account.put('/addresses/:id', async (c) => {
  const db = c.get('db');
  const addr = await ownAddress(c);
  const a = validate(await readJson(c), addressSchema);
  await db.query('update addresses set label = $1, recipient = $2, phone = $3, line = $4, city = $5 where id = $6',
    [a.label, a.recipient, a.phone, a.line, a.city, addr.id]);
  if (a.isDefault) await setDefault(db, c.get('user').id, addr.id);
  return c.json({ ok: true, addresses: await listAddresses(db, c.get('user').id) });
});

account.post('/addresses/:id/default', async (c) => {
  const addr = await ownAddress(c);
  await setDefault(c.get('db'), c.get('user').id, addr.id);
  return c.json({ ok: true, addresses: await listAddresses(c.get('db'), c.get('user').id) });
});

account.delete('/addresses/:id', async (c) => {
  const db = c.get('db');
  const addr = await ownAddress(c);
  await db.query('delete from addresses where id = $1', [addr.id]);
  if (addr.is_default) {
    const [next] = await db.query('select id from addresses where user_id = $1 order by id limit 1', [c.get('user').id]);
    if (next) await setDefault(db, c.get('user').id, next.id);
  }
  return c.json({ ok: true, addresses: await listAddresses(db, c.get('user').id) });
});

// ----------------------------------------------------------- Espace vendeur
account.post('/seller-request', async (c) => {
  const data = validate(await readJson(c), {
    shopName: v.string({ min: 2, max: 80 }),
    shopDescription: v.string({ max: 1000, optional: true })
  });
  const u = c.get('user');
  if (u.role === 'admin') throw conflict('Un compte administrateur ne peut pas devenir vendeur.');
  if (u.seller_status === 'approved') throw conflict('Votre espace vendeur est déjà actif.');
  if (u.seller_status === 'pending') throw conflict('Votre demande est déjà en cours d’examen.');
  if (u.seller_status === 'revoked') throw conflict('Vos droits vendeur ont été retirés. Contactez l’administration.');
  // Demande "en attente" : SEUL un administrateur peut l'approuver.
  const user = await updateProfile(c.get('db'), u.id, { seller_status: 'pending', shop_name: data.shopName, shop_description: data.shopDescription || null });
  return c.json({ ok: true, user: toPublicUser(user), message: 'Demande envoyée. Un administrateur va l’examiner.' });
});

// --------------------------------------------------- Donnees personnelles
account.get('/export', async (c) => {
  const db = c.get('db');
  const id = c.get('user').id;
  const orders = [];
  for (const o of await listForUser(db, id)) orders.push(await getOrder(db, o.id));
  const data = {
    exportedAt: new Date().toISOString(),
    account: toPublicUser(c.get('user')),
    preferences: publicPreferences(await getPreferences(db, id)),
    addresses: await listAddresses(db, id),
    favorites: await db.query('select p.title, f.created_at from favorites f join products p on p.id = f.product_id where f.user_id = $1', [id]),
    orders,
    logins: await db.query('select success, reason, ip, user_agent, created_at from login_events where user_id = $1 order by id desc', [id]),
    searches: await db.query('select query, created_at from search_history where user_id = $1 order by id desc', [id]),
    viewedProducts: await db.query('select product_title, viewed_at from viewed_products where user_id = $1 order by id desc', [id])
  };
  c.header('Content-Disposition', 'attachment; filename="azriel-paradise-mes-donnees.json"');
  return c.json(data);
});

/** Suppression du compte : commandes anonymisees et conservees, tout le reste efface. */
export async function deleteAccount(c, userId) {
  const db = c.get('db');
  await db.tx(async (tx) => {
    await tx.query("update products set status = 'removed', updated_at = now() where seller_id = $1", [userId]);
    await tx.query("update orders set customer_name = 'Client supprimé', customer_phone = '-', delivery_address = null where user_id = $1", [userId]);
  });
  // Supprime l'identite Supabase : le profil et toutes ses donnees suivent (ON DELETE CASCADE).
  await c.get('auth')().deleteUser(userId);
  await db.query('delete from profiles where id = $1', [userId]);
}

account.delete('/', sensitive, async (c) => {
  const { password } = validate(await readJson(c), { password: v.string({ max: 200, trim: false }) });
  await checkPassword(c, password);
  if (c.get('user').role === 'admin') throw conflict('Un compte administrateur ne peut pas être supprimé depuis l’interface.');
  await deleteAccount(c, c.get('user').id);
  clearSessionCookies(c);
  return c.json({ ok: true, message: 'Votre compte a été supprimé.' });
});

// ------------------------------------------- Notifications, historique, aide
account.get('/notifications', async (c) => {
  const rows = await c.get('db').query('select id, type, title, body, link, read_at, created_at from notifications where user_id = $1 order by id desc limit 50', [c.get('user').id]);
  return c.json({ ok: true, notifications: rows, unread: rows.filter(n => !n.read_at).length });
});

account.post('/notifications/read', async (c) => {
  await c.get('db').query('update notifications set read_at = now() where user_id = $1 and read_at is null', [c.get('user').id]);
  return c.json({ ok: true });
});

account.delete('/history', async (c) => {
  const db = c.get('db');
  await db.query('delete from search_history where user_id = $1', [c.get('user').id]);
  await db.query('delete from viewed_products where user_id = $1', [c.get('user').id]);
  return c.json({ ok: true });
});

account.post('/reports', rateLimit({ windowMs: 3600_000, max: 10, key: (c) => `u${c.get('user').id}` }), async (c) => {
  const data = validate(await readJson(c), {
    category: v.string({ oneOf: ['bug', 'order', 'payment', 'account', 'seller', 'other'] }),
    message: v.string({ min: 10, max: 2000 }),
    page: v.string({ max: 200, optional: true })
  });
  await c.get('db').query('insert into reports (user_id, category, message, page) values ($1, $2, $3, $4)', [c.get('user').id, data.category, data.message, data.page || null]);
  return c.json({ ok: true, message: 'Signalement envoyé. L’équipe vous répondra par notification.' }, 201);
});

account.get('/reports', async (c) => c.json({
  ok: true,
  reports: await c.get('db').query('select id, category, message, status, admin_note, created_at, resolved_at from reports where user_id = $1 order by id desc limit 20', [c.get('user').id])
}));
