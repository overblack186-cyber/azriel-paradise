// Sessions, roles et protections de l'API.
//
// Session : les jetons Supabase (acces 1 h + renouvellement) sont stockes dans
// des cookies HttpOnly (illisibles par le JavaScript de la page), Secure,
// SameSite=Lax. A chaque requete :
//   1. le jeton d'acces est verifie (signature, expiration) ; expire -> renouvele ;
//   2. la session doit encore exister dans auth.sessions : une deconnexion, un
//      changement de mot de passe ou un bannissement prennent effet IMMEDIATEMENT ;
//   3. le profil est charge et son statut verifie (suspendu / banni).
// Les roles sont verifies cote serveur sur chaque route protegee.
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { HttpError, unauthorized, forbidden } from './lib/http.js';
import { getProfile } from './repos.js';

const AT = 'ap_at';
const RT = 'ap_rt';

const cookieOpts = (env, maxAge) => ({
  path: '/', httpOnly: true, sameSite: 'Lax', secure: env.COOKIE_SECURE !== 'false', maxAge
});

export function setSessionCookies(c, session) {
  setCookie(c, AT, session.accessToken, cookieOpts(c.env, Math.max(60, session.expiresIn)));
  setCookie(c, RT, session.refreshToken, cookieOpts(c.env, 60 * 60 * 24 * 30));
}

export function clearSessionCookies(c) {
  deleteCookie(c, AT, cookieOpts(c.env, 0));
  deleteCookie(c, RT, cookieOpts(c.env, 0));
}

export async function loadSession(c, next) {
  c.set('user', null);
  c.set('blocked', null);
  const at = getCookie(c, AT);
  const rt = getCookie(c, RT);
  if (!at && !rt) return next();

  const auth = c.get('auth')();
  let token = at;
  let claims = await auth.verify(token);
  if (!claims && rt) {
    try {
      const { session } = await auth.refresh(rt);
      setSessionCookies(c, session);
      token = session.accessToken;
      claims = await auth.verify(token);
    } catch {
      claims = null;
    }
  }
  if (!claims || !claims.sub) { clearSessionCookies(c); return next(); }

  const db = c.get('db');
  const [alive] = await db.query('select 1 from auth.sessions where id = $1 and user_id = $2', [claims.session_id || null, claims.sub]);
  let user = alive ? await getProfile(db, claims.sub) : null;
  if (!user) { clearSessionCookies(c); return next(); }

  if (user.status === 'suspended' && user.suspended_until && new Date(user.suspended_until) <= new Date()) {
    await db.query("update profiles set status = 'active', status_reason = null, suspended_until = null where id = $1", [user.id]);
    user = await getProfile(db, user.id);
  }
  if (user.status !== 'active') {
    c.set('blocked', { status: user.status, reason: user.status_reason, until: user.suspended_until });
    clearSessionCookies(c);
    return next();
  }
  c.set('user', user);
  c.set('sessionId', claims.session_id);
  c.set('accessToken', token);
  return next();
}

export function blockedError(b) {
  if (b.status === 'banned') return new HttpError(403, `Ce compte a été banni.${b.reason ? ' Motif : ' + b.reason : ''}`, 'ACCOUNT_BANNED');
  const until = b.until ? ` jusqu’au ${new Date(b.until).toLocaleString('fr-FR', { timeZone: 'Africa/Abidjan' })}` : '';
  return new HttpError(403, `Ce compte est suspendu${until}.${b.reason ? ' Motif : ' + b.reason : ''}`, 'ACCOUNT_SUSPENDED');
}

export const requireAuth = async (c, next) => {
  if (c.get('user')) return next();
  if (c.get('blocked')) throw blockedError(c.get('blocked'));
  throw unauthorized();
};

export const requireAdmin = async (c, next) => {
  await requireAuth(c, async () => {});
  if (c.get('user').role !== 'admin') throw forbidden('Vous n’avez pas les droits nécessaires.');
  return next();
};

export const requireSeller = async (c, next) => {
  await requireAuth(c, async () => {});
  const u = c.get('user');
  // Un administrateur peut aussi tenir une boutique (seller_status approuve).
  if (!['seller', 'admin'].includes(u.role) || u.seller_status !== 'approved') throw forbidden('Espace réservé aux vendeurs approuvés.');
  return next();
};

// ------------------------------------------------------------- Protections
export async function securityHeaders(c, next) {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('X-XSS-Protection', '0');
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate, private');
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
/** CSRF : une requete qui modifie des donnees doit venir du site lui-meme (ou d'ALLOWED_ORIGINS). */
export async function originCheck(c, next) {
  if (SAFE.has(c.req.method)) return next();

  // Protection par métadonnées Fetch (navigateurs récents)
  const fetchSite = c.req.header('sec-fetch-site');
  if (fetchSite === 'cross-site') {
    throw forbidden('Origine de la requête non autorisée.');
  }

  const self = new URL(c.req.url).origin;
  const allowed = String(c.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
  if (c.env.PUBLIC_URL) allowed.push(String(c.env.PUBLIC_URL).replace(/\/$/, ''));

  const origin = c.req.header('origin');
  if (origin) {
    if (origin === self || allowed.includes(origin)) return next();
    throw forbidden('Origine de la requête non autorisée.');
  }

  // Si Origin est omis, contrôle de secours via Referer
  const referer = c.req.header('referer');
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (refOrigin === self || allowed.includes(refOrigin)) return next();
      throw forbidden('Origine de la requête non autorisée.');
    } catch {
      throw forbidden('Origine de la requête non autorisée.');
    }
  }

  return next();
}

/** Récupération sécurisée de l'adresse IP cliente (priorité à Netlify Edge / Cloudflare). */
export function getClientIp(c) {
  const nfIp = c.req.header('x-nf-client-connection-ip');
  if (nfIp && nfIp.trim()) return nfIp.trim();
  const cfIp = c.req.header('cf-connecting-ip');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const fwd = c.req.header('x-forwarded-for');
  if (fwd && fwd.trim()) {
    const parts = fwd.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length) return parts[0];
  }
  return 'local';
}

// Limitation simple par instance de la fonction (complete les limites de
// Supabase Auth et le verrouillage de compte stocke en base, qui lui est global).
const buckets = new Map();
export function rateLimit({ windowMs, max, key = (c) => getClientIp(c) }) {
  return async (c, next) => {
    if (c.env.RATE_LIMIT_DISABLED === 'true') return next();
    const k = `${new URL(c.req.url).pathname}:${key(c)}`;
    const now = Date.now();
    let b = buckets.get(k);
    if (!b || b.reset <= now) { b = { count: 0, reset: now + windowMs }; buckets.set(k, b); }
    b.count += 1;
    if (buckets.size > 5000) for (const [kk, bb] of buckets) if (bb.reset <= now) buckets.delete(kk);
    if (b.count > max) {
      c.header('Retry-After', String(Math.ceil((b.reset - now) / 1000)));
      throw new HttpError(429, 'Trop de tentatives. Réessayez plus tard.', 'RATE_LIMITED');
    }
    return next();
  };
}
