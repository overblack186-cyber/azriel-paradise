/**
 * middleware/auth.js
 * ----------------------------------------------------------------------------
 * Authentification par session :
 *   - le jeton de session est dans un cookie HttpOnly (inaccessible au
 *     JavaScript de la page, donc non volable par une injection de script),
 *     SameSite=Lax, Secure en production ;
 *   - a chaque requete, loadSession() retrouve la session et l'utilisateur,
 *     puis verifie son statut (suspendu / banni) ;
 *   - requireAuth / requireRole / requireAdmin / requireSeller protegent les
 *     routes COTE SERVEUR. Masquer un bouton dans l'interface n'est jamais
 *     considere comme une protection.
 * ----------------------------------------------------------------------------
 */

const sessionRepo = require('../db/repositories/sessionRepository');
const userRepo = require('../db/repositories/userRepository');
const db = require('../db/database');
const { unauthorized, forbidden, HttpError } = require('../lib/http');

const COOKIE_NAME = 'ap_session';

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  header.split(';').forEach(part => {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
    }
  });
  return out;
}

function cookieSecure() {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

function setSessionCookie(res, token, maxAgeSeconds) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (cookieSecure()) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res) {
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (cookieSecure()) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

/**
 * Charge req.user (utilisateur actif) et req.session. Un compte suspendu ou
 * banni n'est pas authentifie : req.blocked contient alors la raison.
 */
function loadSession(req, res, next) {
  req.cookies = parseCookies(req.headers.cookie);
  const token = req.cookies[COOKIE_NAME];
  req.user = null;
  req.session = null;
  req.blocked = null;
  if (!token) return next();

  const session = sessionRepo.findValid(token);
  if (!session) {
    clearSessionCookie(res);
    return next();
  }
  let user = userRepo.getById(session.user_id);
  if (!user || user.status === 'deleted') {
    sessionRepo.destroyByToken(token);
    clearSessionCookie(res);
    return next();
  }
  // Fin de suspension automatique
  if (user.status === 'suspended' && user.suspended_until) {
    const ended = db.get("SELECT datetime('now') >= ? AS ended", [user.suspended_until]).ended;
    if (ended) user = userRepo.setStatus(user.id, 'active');
  }
  if (user.status !== 'active') {
    req.blocked = { status: user.status, reason: user.status_reason, until: user.suspended_until };
    if (user.status === 'banned') {
      sessionRepo.destroyByToken(token);
      clearSessionCookie(res);
    }
    return next();
  }
  sessionRepo.touch(session.id);
  req.user = user;
  req.session = session;
  req.sessionToken = token;
  next();
}

function blockedError(blocked) {
  if (blocked.status === 'banned') {
    return new HttpError(403, `Ce compte a été banni.${blocked.reason ? ' Motif : ' + blocked.reason : ''}`, 'ACCOUNT_BANNED');
  }
  return new HttpError(403, `Ce compte est suspendu${blocked.until ? ' jusqu’au ' + blocked.until + ' (UTC)' : ''}.${blocked.reason ? ' Motif : ' + blocked.reason : ''}`, 'ACCOUNT_SUSPENDED');
}

function requireAuth(req, res, next) {
  if (req.user) return next();
  if (req.blocked) return next(blockedError(req.blocked));
  next(unauthorized());
}

function requireRole(...roles) {
  return (req, res, next) => {
    requireAuth(req, res, (err) => {
      if (err) return next(err);
      if (!roles.includes(req.user.role)) return next(forbidden('Vous n’avez pas les droits nécessaires.'));
      next();
    });
  };
}

const requireAdmin = requireRole('admin');

/** Vendeur approuve (role seller). Un admin n'est pas automatiquement vendeur. */
function requireSeller(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role !== 'seller' || req.user.seller_status !== 'approved') {
      return next(forbidden('Espace réservé aux vendeurs approuvés.'));
    }
    next();
  });
}

module.exports = {
  COOKIE_NAME, parseCookies, setSessionCookie, clearSessionCookie,
  loadSession, requireAuth, requireRole, requireAdmin, requireSeller, blockedError
};
