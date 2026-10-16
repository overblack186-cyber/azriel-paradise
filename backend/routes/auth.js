/**
 * routes/auth.js
 * ----------------------------------------------------------------------------
 *   POST /api/auth/register   { username, email, password, name?, phone? }
 *   POST /api/auth/login      { identifier (e-mail OU nom d'utilisateur), password }
 *   POST /api/auth/logout
 *   GET  /api/auth/me         -> utilisateur connecte + preferences (ou user: null)
 *   POST /api/auth/forgot     { identifier }   (e-mail envoye si SMTP configure)
 *   POST /api/auth/reset      { token, password }
 *
 * Protections : mots de passe haches (scrypt), limitation par IP, verrouillage
 * temporaire du compte apres 5 echecs, messages d'erreur identiques que
 * l'identifiant existe ou non, aucun champ "role" accepte a l'inscription.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const userRepo = require('../db/repositories/userRepository');
const sessionRepo = require('../db/repositories/sessionRepository');
const favoriteRepo = require('../db/repositories/favoriteRepository');
const { hashPassword, verifyPassword, dummyHash } = require('../lib/security');
const { v, validate, USERNAME_RE, EMAIL_RE, PHONE_RE } = require('../lib/validate');
const { asyncHandler, HttpError, badRequest, conflict } = require('../lib/http');
const { setSessionCookie, clearSessionCookie, blockedError } = require('../middleware/auth');
const { rateLimit } = require('../middleware/protection');
const mailer = require('../services/mailer');
const security = require('../services/securityEvents');

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
const PASSWORD_RULE = v.string({ min: 8, max: 200, trim: false });

function publicPreferences(p) {
  if (!p) return null;
  return {
    theme: p.theme,
    accent: p.accent,
    textSize: p.text_size,
    highContrast: !!p.high_contrast,
    reduceMotion: p.reduce_motion,
    navLabels: !!p.nav_labels,
    dateFormat: p.date_format,
    timezone: p.timezone,
    notifOrders: !!p.notif_orders,
    notifSeller: !!p.notif_seller,
    notifFavorites: !!p.notif_favorites,
    notifPromos: !!p.notif_promos,
    marketingConsentAt: p.marketing_consent_at || null,
    personalization: !!p.personalization
  };
}

function mePayload(user) {
  return {
    user: userRepo.toPublic(user),
    preferences: publicPreferences(userRepo.getPreferences(user.id)),
    favoriteIds: favoriteRepo.ids(user.id)
  };
}

function openSession(req, res, user) {
  const { token, maxAgeSeconds } = sessionRepo.create(user.id, { ip: req.ip, userAgent: req.get('user-agent') });
  setSessionCookie(res, token, maxAgeSeconds);
}

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 15 });
const forgotLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 8 });

router.post('/register', registerLimiter, asyncHandler(async (req, res) => {
  const data = validate(req.body, {
    username: v.string({ min: 3, max: 30, pattern: USERNAME_RE, label: '3 à 30 caractères : lettres, chiffres, point, tiret ou tiret bas.' }),
    email: v.string({ max: 254, pattern: EMAIL_RE, label: 'Adresse e-mail invalide.', lower: true }),
    password: PASSWORD_RULE,
    name: v.string({ max: 100, optional: true }),
    phone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide (8 à 20 chiffres).' })
  });
  if (EMAIL_RE.test(data.username)) throw badRequest('Le nom d’utilisateur ne peut pas être une adresse e-mail.', { username: 'Format invalide.' });

  const fields = {};
  if (userRepo.usernameTaken(data.username)) fields.username = 'Ce nom d’utilisateur est déjà pris.';
  if (userRepo.emailTaken(data.email)) fields.email = 'Un compte existe déjà avec cette adresse.';
  if (Object.keys(fields).length) throw new HttpError(409, 'Compte déjà existant.', 'ALREADY_EXISTS', fields);

  const passwordHash = await hashPassword(data.password);
  // Le role est TOUJOURS "buyer" a l'inscription, quoi qu'envoie le navigateur.
  const user = userRepo.create({ ...data, passwordHash, role: 'buyer' });
  openSession(req, res, user);
  res.status(201).json({ ok: true, ...mePayload(user) });
}));

router.post('/login', loginLimiter, asyncHandler(async (req, res) => {
  const { identifier, password } = validate(req.body, {
    identifier: v.string({ max: 254 }),
    password: v.string({ max: 200, trim: false })
  });
  const invalid = new HttpError(401, 'Identifiant ou mot de passe incorrect.', 'INVALID_CREDENTIALS');

  const user = userRepo.findByIdentifier(identifier);
  if (!user || !user.password_hash) {
    await verifyPassword(password, await dummyHash()); // meme cout en temps
    throw invalid;
  }
  if (userRepo.isLocked(user)) {
    security.recordLogin(req, user.id, false, 'locked');
    throw new HttpError(429, `Trop de tentatives échouées. Réessayez dans ${LOCK_MINUTES} minutes.`, 'ACCOUNT_LOCKED');
  }
  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) {
    security.recordLogin(req, user.id, false, 'password');
    userRepo.recordLoginFailure(user.id, MAX_FAILED, LOCK_MINUTES);
    if (userRepo.getById(user.id).locked_until) {
      security.alert(user.id, 'Compte verrouillé temporairement', `${MAX_FAILED} tentatives de connexion échouées. Si ce n’était pas vous, changez votre mot de passe.`);
    }
    throw invalid;
  }
  // Le statut n'est revele qu'apres un mot de passe correct.
  if (user.status === 'banned') security.recordLogin(req, user.id, false, 'banned');
  if (user.status === 'banned') throw blockedError({ status: 'banned', reason: user.status_reason });
  if (user.status === 'suspended') {
    const fresh = userRepo.getById(user.id);
    const ended = fresh.suspended_until && new Date(fresh.suspended_until.replace(' ', 'T') + 'Z') <= new Date();
    if (!ended) security.recordLogin(req, user.id, false, 'suspended');
    if (!ended) throw blockedError({ status: 'suspended', reason: user.status_reason, until: user.suspended_until });
    userRepo.setStatus(user.id, 'active');
  }

  userRepo.recordLoginSuccess(user.id);
  security.onSuccessfulLogin(req, user.id);
  openSession(req, res, user);
  res.json({ ok: true, ...mePayload(userRepo.getById(user.id)) });
}));

router.post('/logout', (req, res) => {
  sessionRepo.destroyByToken(req.cookies && req.cookies.ap_session);
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) {
    return res.json({ ok: true, user: null, blocked: req.blocked || null });
  }
  res.json({ ok: true, ...mePayload(req.user) });
});

router.post('/forgot', forgotLimiter, asyncHandler(async (req, res) => {
  const { identifier } = validate(req.body, { identifier: v.string({ max: 254 }) });
  const user = userRepo.findByIdentifier(identifier);
  let emailSent = false;
  if (user && user.email && user.status !== 'banned' && mailer.isConfigured()) {
    const token = sessionRepo.createPasswordReset(user.id, { minutes: 60 });
    const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
    try {
      emailSent = await mailer.sendPasswordReset(user.email, `${base}/#/reset/${token}`);
    } catch (e) {
      console.error('[auth/forgot] Echec d’envoi de l’e-mail :', e.message);
    }
  }
  // Reponse identique que le compte existe ou non (pas d'enumeration).
  res.json({
    ok: true,
    emailDelivery: mailer.isConfigured(),
    message: mailer.isConfigured()
      ? 'Si un compte correspond, un e-mail de réinitialisation vient d’être envoyé.'
      : 'La réinitialisation par e-mail n’est pas encore activée. Contactez le support Azriel Paradise sur WhatsApp : un administrateur vous enverra un lien sécurisé.'
  });
  void emailSent;
}));

router.post('/reset', asyncHandler(async (req, res) => {
  const { token, password } = validate(req.body, {
    token: v.string({ min: 20, max: 200 }),
    password: PASSWORD_RULE
  });
  const userId = sessionRepo.consumePasswordReset(token);
  if (!userId) throw conflict('Lien invalide ou expiré.', 'INVALID_TOKEN');
  const user = userRepo.getById(userId);
  if (!user || user.status === 'deleted' || user.status === 'banned') throw conflict('Lien invalide ou expiré.', 'INVALID_TOKEN');
  userRepo.setPassword(userId, await hashPassword(password));
  sessionRepo.destroyAllForUser(userId); // deconnecte tous les appareils
  security.alert(userId, 'Mot de passe réinitialisé', 'Votre mot de passe a été modifié via un lien de réinitialisation. Tous vos appareils ont été déconnectés.');
  res.json({ ok: true, message: 'Mot de passe modifié. Vous pouvez vous connecter.' });
}));

module.exports = router;
module.exports.mePayload = mePayload;
module.exports.publicPreferences = publicPreferences;
module.exports.PASSWORD_RULE = PASSWORD_RULE;
