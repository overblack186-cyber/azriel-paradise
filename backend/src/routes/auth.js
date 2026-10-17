// /api/auth : inscription, connexion (e-mail OU nom d'utilisateur), deconnexion,
// session apres confirmation d'e-mail, mot de passe oublie, reinitialisation.
// Le hachage et la verification des mots de passe sont faits par Supabase Auth.
import { Hono } from 'hono';
import { v, validate, USERNAME_RE, EMAIL_RE, PHONE_RE } from '../lib/validate.js';
import { HttpError, badRequest, conflict, readJson } from '../lib/http.js';
import { AuthError } from '../services/supabase.js';
import { setSessionCookies, clearSessionCookies, blockedError, rateLimit } from '../middleware.js';
import { toPublicUser, getProfile, findByIdentifier, getPreferences, publicPreferences, favoriteIds } from '../repos.js';
import { recordLogin, onSuccessfulLogin, securityAlert, notify } from '../services/audit.js';

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
export const PASSWORD_RULE = v.string({ min: 8, max: 72, trim: false });

export async function mePayload(db, user) {
  return {
    user: toPublicUser(user),
    preferences: publicPreferences(await getPreferences(db, user.id)),
    favoriteIds: await favoriteIds(db, user.id)
  };
}

export const siteUrl = (c) => String(c.env.PUBLIC_URL || new URL(c.req.url).origin).replace(/\/$/, '');

/** Traduit les erreurs de Supabase Auth en messages clairs. */
function authFailure(e) {
  if (!(e instanceof AuthError)) throw e;
  const code = e.code;
  if (code === 'user_already_exists' || code === 'email_exists') return new HttpError(409, 'Un compte existe déjà avec cette adresse.', 'ALREADY_EXISTS', { email: 'Un compte existe déjà avec cette adresse.' });
  if (code === 'weak_password') return badRequest('Mot de passe trop faible.', { password: 'Choisissez un mot de passe plus long et plus varié.' });
  if (code === 'email_address_invalid' || code === 'validation_failed') return badRequest('Adresse e-mail refusée.', { email: 'Adresse e-mail invalide.' });
  if (code.includes('rate_limit')) return new HttpError(429, 'Trop de demandes. Réessayez dans quelques minutes.', 'RATE_LIMITED');
  if (code === 'email_not_confirmed') return new HttpError(403, 'Confirmez d’abord votre adresse e-mail grâce au lien reçu par e-mail.', 'EMAIL_NOT_CONFIRMED');
  if (code === 'signup_disabled') return new HttpError(403, 'Les inscriptions sont fermées pour le moment.', 'SIGNUP_DISABLED');
  return new HttpError(502, 'Le service d’authentification a refusé la demande. Réessayez.', 'AUTH_ERROR');
}

export const auth = new Hono();

auth.post('/register', rateLimit({ windowMs: 3600_000, max: 15 }), async (c) => {
  const db = c.get('db');
  const data = validate(await readJson(c), {
    username: v.string({ min: 3, max: 30, pattern: USERNAME_RE, label: '3 à 30 caractères : lettres, chiffres, point, tiret ou tiret bas.' }),
    email: v.string({ max: 254, pattern: EMAIL_RE, label: 'Adresse e-mail invalide.', lower: true }),
    password: PASSWORD_RULE,
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide (8 à 20 chiffres).' }),
    accountType: v.string({ oneOf: ['buyer', 'seller'], optional: true }),
    shopName: v.string({ min: 2, max: 80, optional: true }),
    shopDescription: v.string({ max: 1000, optional: true })
  });
  const wantsShop = data.accountType === 'seller';
  if (wantsShop && !data.shopName) throw badRequest('Indiquez le nom de votre boutique.', { shopName: 'Nom de boutique requis (2 caractères minimum).' });
  const fields = {};
  const [u1] = await db.query('select 1 from profiles where lower(username) = lower($1)', [data.username]);
  if (u1) fields.username = 'Ce nom d’utilisateur est déjà pris.';
  const [u2] = await db.query('select 1 from profiles where lower(email) = $1', [data.email]);
  if (u2) fields.email = 'Un compte existe déjà avec cette adresse.';
  if (Object.keys(fields).length) throw new HttpError(409, 'Compte déjà existant.', 'ALREADY_EXISTS', fields);

  const supa = c.get('auth')();
  let res;
  try { res = await supa.signUp(data.email, data.password, `${siteUrl(c)}/`); } catch (e) { throw authFailure(e); }
  try {
    // Le role est TOUJOURS "buyer" a l'inscription, quoi qu'envoie le navigateur. Un futur
    // vendeur depose seulement une demande ("pending") : SEUL un administrateur peut l'approuver.
    await db.tx(async (tx) => {
      await tx.query('insert into profiles (id, username, email, phone, role, seller_status, shop_name, shop_description) values ($1, $2, $3, $4, $5, $6, $7, $8)',
        [res.userId, data.username, data.email, data.phone || null, 'buyer', wantsShop ? 'pending' : 'none', wantsShop ? data.shopName : null, wantsShop ? data.shopDescription || null : null]);
      await tx.query('insert into user_preferences (user_id) values ($1) on conflict do nothing', [res.userId]);
    });
  } catch (e) {
    await supa.deleteUser(res.userId).catch(() => {});
    if (e && e.code === '23505') throw new HttpError(409, 'Compte déjà existant.', 'ALREADY_EXISTS', { username: 'Ce nom d’utilisateur est déjà pris.' });
    throw e;
  }
  if (wantsShop) {
    for (const a of await db.query("select id from profiles where role = 'admin' and status = 'active'")) {
      await notify(db, a.id, { type: 'seller', title: 'Nouvelle demande vendeur', body: `${data.username} – boutique « ${data.shopName} »`, link: '#/admin?tab=users&sellerStatus=pending' });
    }
  }
  if (!res.session) {
    return c.json({ ok: true, needsConfirmation: true, message: 'Compte créé. Ouvrez l’e-mail de confirmation que nous venons de vous envoyer pour activer votre compte.' }, 201);
  }
  setSessionCookies(c, res.session);
  await onSuccessfulLogin(c, res.userId);
  return c.json({ ok: true, ...(await mePayload(db, await getProfile(db, res.userId))) }, 201);
});

auth.post('/login', rateLimit({ windowMs: 900_000, max: 30 }), async (c) => {
  const db = c.get('db');
  const { identifier, password } = validate(await readJson(c), {
    identifier: v.string({ max: 254 }),
    password: v.string({ max: 200, trim: false })
  });
  const invalid = new HttpError(401, 'Identifiant ou mot de passe incorrect.', 'INVALID_CREDENTIALS');
  const profile = await findByIdentifier(db, identifier);
  if (!profile || !profile.email) throw invalid;
  if (profile.locked_until && new Date(profile.locked_until) > new Date()) {
    await recordLogin(c, profile.id, false, 'locked');
    throw new HttpError(429, `Trop de tentatives échouées. Réessayez dans ${LOCK_MINUTES} minutes.`, 'ACCOUNT_LOCKED');
  }
  const supa = c.get('auth')();
  let res;
  try {
    res = await supa.signIn(profile.email, password);
  } catch (e) {
    if (e instanceof AuthError && (e.code === 'invalid_credentials' || e.code === 'invalid_grant' || e.status === 400)) {
      if (e.code === 'email_not_confirmed') throw authFailure(e);
      await recordLogin(c, profile.id, false, 'password');
      const [p] = await db.query('update profiles set failed_logins = failed_logins + 1 where id = $1 returning failed_logins', [profile.id]);
      if (p.failed_logins >= MAX_FAILED) {
        await db.query(`update profiles set failed_logins = 0, locked_until = now() + interval '${LOCK_MINUTES} minutes' where id = $1`, [profile.id]);
        await securityAlert(db, profile.id, 'Compte verrouillé temporairement', `${MAX_FAILED} tentatives de connexion échouées. Si ce n’était pas vous, changez votre mot de passe.`);
      }
      throw invalid;
    }
    throw authFailure(e);
  }
  // Le statut n'est revele qu'apres un mot de passe correct.
  const claims = await supa.verify(res.session.accessToken);
  const fresh = await getProfile(db, profile.id);
  const stillSuspended = fresh.status === 'suspended' && (!fresh.suspended_until || new Date(fresh.suspended_until) > new Date());
  if (fresh.status === 'banned' || stillSuspended) {
    if (claims && claims.session_id) await db.query('delete from auth.sessions where id = $1', [claims.session_id]);
    await recordLogin(c, profile.id, false, fresh.status);
    throw blockedError({ status: fresh.status, reason: fresh.status_reason, until: fresh.suspended_until });
  }
  if (fresh.status === 'suspended') await db.query("update profiles set status = 'active', status_reason = null, suspended_until = null where id = $1", [profile.id]);
  await db.query('update profiles set failed_logins = 0, locked_until = null, last_login_at = now() where id = $1', [profile.id]);
  await onSuccessfulLogin(c, profile.id);
  setSessionCookies(c, res.session);
  return c.json({ ok: true, ...(await mePayload(db, await getProfile(db, profile.id))) });
});

auth.post('/logout', async (c) => {
  if (c.get('sessionId')) await c.get('db').query('delete from auth.sessions where id = $1', [c.get('sessionId')]);
  clearSessionCookies(c);
  return c.json({ ok: true });
});

auth.get('/me', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ ok: true, user: null, blocked: c.get('blocked') || null });
  return c.json({ ok: true, ...(await mePayload(c.get('db'), user)) });
});

/** Apres le clic sur le lien de confirmation d'e-mail : le navigateur transmet les jetons recus. */
auth.post('/session', rateLimit({ windowMs: 900_000, max: 30 }), async (c) => {
  const db = c.get('db');
  const { accessToken, refreshToken } = validate(await readJson(c), {
    accessToken: v.string({ min: 20, max: 4000, trim: false }),
    refreshToken: v.string({ min: 5, max: 400, trim: false })
  });
  const claims = await c.get('auth')().verify(accessToken);
  if (!claims) throw conflict('Lien invalide ou expiré.', 'INVALID_TOKEN');
  const user = await getProfile(db, claims.sub);
  if (!user) throw conflict('Compte introuvable.', 'INVALID_TOKEN');
  if (user.status !== 'active') throw blockedError({ status: user.status, reason: user.status_reason, until: user.suspended_until });
  setSessionCookies(c, { accessToken, refreshToken, expiresIn: Math.max(60, (claims.exp || 0) - Math.floor(Date.now() / 1000)) });
  await onSuccessfulLogin(c, user.id);
  return c.json({ ok: true, ...(await mePayload(db, user)) });
});

auth.post('/forgot', rateLimit({ windowMs: 3600_000, max: 8 }), async (c) => {
  const { identifier } = validate(await readJson(c), { identifier: v.string({ max: 254 }) });
  const user = await findByIdentifier(c.get('db'), identifier);
  if (user && user.email && user.status !== 'banned') {
    try { await c.get('auth')().sendRecovery(user.email, `${siteUrl(c)}/`); } catch (e) {
      console.error('[auth/forgot] envoi refuse :', e.code || e.message);
    }
  }
  // Reponse identique que le compte existe ou non (pas d'enumeration des comptes).
  return c.json({ ok: true, emailDelivery: true, message: 'Si un compte correspond, un e-mail de réinitialisation vient d’être envoyé. Pensez à vérifier les indésirables.' });
});

auth.post('/reset', rateLimit({ windowMs: 900_000, max: 10 }), async (c) => {
  const db = c.get('db');
  const { token, password } = validate(await readJson(c), {
    token: v.string({ min: 20, max: 4000, trim: false }),
    password: PASSWORD_RULE
  });
  const supa = c.get('auth')();
  const claims = await supa.verify(token);
  if (!claims || !claims.sub) throw conflict('Lien invalide ou expiré. Demandez un nouveau lien.', 'INVALID_TOKEN');
  const user = await getProfile(db, claims.sub);
  if (!user || user.status === 'banned') throw conflict('Lien invalide ou expiré.', 'INVALID_TOKEN');
  try { await supa.updateUser(user.id, { password }); } catch (e) { throw authFailure(e); }
  await db.query('delete from auth.sessions where user_id = $1', [user.id]); // deconnecte tous les appareils
  await db.query('update profiles set failed_logins = 0, locked_until = null where id = $1', [user.id]);
  await securityAlert(db, user.id, 'Mot de passe réinitialisé', 'Votre mot de passe a été modifié via un lien de réinitialisation. Tous vos appareils ont été déconnectés.');
  clearSessionCookies(c);
  return c.json({ ok: true, message: 'Mot de passe modifié. Vous pouvez vous connecter.' });
});
