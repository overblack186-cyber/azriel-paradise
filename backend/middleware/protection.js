/**
 * middleware/protection.js
 * ----------------------------------------------------------------------------
 *  - securityHeaders : en-tetes de securite (CSP, anti-iframe, nosniff...).
 *  - originCheck     : protection CSRF. Pour toute requete qui modifie des
 *    donnees (POST/PUT/PATCH/DELETE), si le navigateur envoie un en-tete
 *    Origin, il doit correspondre au site lui-meme ou a ALLOWED_ORIGINS.
 *    (Complete le cookie SameSite=Lax.)
 *  - rateLimit       : limitation simple en memoire par cle (IP, identifiant).
 *    Suffisant pour une instance unique ; avec plusieurs instances, utiliser
 *    un stockage partage (Redis).
 * ----------------------------------------------------------------------------
 */

const { HttpError, forbidden } = require('../lib/http');

function allowedOrigins() {
  return (process.env.ALLOWED_ORIGINS || '')
    .split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
}

function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self'",
      "img-src 'self' data: blob: https:",
      "connect-src 'self'",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'"
    ].join('; ')
  });
  if (process.env.NODE_ENV === 'production') {
    res.set('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function originCheck(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin) return next(); // clients hors navigateur (curl, webhooks, tests)
  const self = `${req.protocol}://${req.get('host')}`;
  if (origin === self || allowedOrigins().includes(origin)) return next();
  next(forbidden('Origine de la requête non autorisée.'));
}

/** Configuration CORS : uniquement les origines listees dans ALLOWED_ORIGINS. */
function corsOptions() {
  const list = allowedOrigins();
  return {
    origin(origin, cb) {
      if (!origin || list.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    credentials: true
  };
}

const buckets = new Map();

function rateLimit({ windowMs, max, key = (req) => req.ip, message = 'Trop de tentatives. Réessayez plus tard.' }) {
  return (req, res, next) => {
    if (process.env.RATE_LIMIT_DISABLED === 'true') return next();
    const k = `${req.baseUrl}${req.path}:${key(req)}`;
    const now = Date.now();
    let b = buckets.get(k);
    if (!b || b.reset <= now) {
      b = { count: 0, reset: now + windowMs };
      buckets.set(k, b);
    }
    b.count += 1;
    if (b.count > max) {
      res.set('Retry-After', String(Math.ceil((b.reset - now) / 1000)));
      return next(new HttpError(429, message, 'RATE_LIMITED'));
    }
    next();
  };
}

// Nettoyage periodique des compteurs expires.
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
}, 60 * 1000).unref();

module.exports = { securityHeaders, originCheck, corsOptions, rateLimit, allowedOrigins };
