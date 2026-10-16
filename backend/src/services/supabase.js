// Client Supabase (Auth + Storage) utilise UNIQUEMENT cote serveur (fonction Netlify).
// - SUPABASE_ANON_KEY  : appels d'authentification publics (inscription, connexion).
// - SUPABASE_SERVICE_ROLE_KEY : operations d'administration (changer un mot de
//   passe, bannir, supprimer, televerser). Secret : jamais envoye au navigateur.
// Les jetons de session (JWT) sont verifies localement avec les cles publiques
// du projet (JWKS), ou avec SUPABASE_JWT_SECRET pour les anciens projets (HS256).
import { createRemoteJWKSet, jwtVerify, decodeProtectedHeader } from 'jose';
import { HttpError } from '../lib/http.js';

export class AuthError extends Error {
  constructor(status, code, message) { super(message || code); this.status = status; this.code = code; }
}

const jwksCache = new Map();

export function createSupabase(env) {
  const base = String(env.SUPABASE_URL || '').replace(/\/$/, '');
  if (!base || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new HttpError(503, 'Configuration Supabase manquante (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).', 'NOT_CONFIGURED');
  }
  const anonHeaders = { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  // Cles "legacy" (JWT) : en-tetes apikey + Authorization. Nouvelles cles "sb_secret_..." :
  // en-tete apikey uniquement (elles ne sont pas des JWT).
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const keyIsJwt = key.split('.').length === 3;
  const serviceAuth = keyIsJwt ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
  const adminHeaders = { ...serviceAuth, 'Content-Type': 'application/json' };

  async function call(path, { method = 'POST', headers = anonHeaders, body } = {}) {
    let res;
    try {
      res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new HttpError(502, 'Le service d’authentification est injoignable. Réessayez.', 'AUTH_UNAVAILABLE');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = data.error_code || data.code || data.error || `http_${res.status}`;
      throw new AuthError(res.status, String(code), data.msg || data.error_description || data.message);
    }
    return data;
  }

  const session = (d) => ({ accessToken: d.access_token, refreshToken: d.refresh_token, expiresIn: d.expires_in || 3600 });

  let jwks = jwksCache.get(base);
  if (!jwks) { jwks = createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`)); jwksCache.set(base, jwks); }

  return {
    /** Inscription. Retourne { userId, session | null } (session null si confirmation d'e-mail requise). */
    async signUp(email, password, redirectTo) {
      const d = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email, password } });
      const user = d.user || d;
      // Supabase renvoie un utilisateur sans "identities" si l'e-mail existe deja.
      if (!user.id || (Array.isArray(user.identities) && user.identities.length === 0)) throw new AuthError(422, 'user_already_exists');
      return { userId: user.id, session: d.access_token ? session(d) : null };
    },
    async signIn(email, password) {
      const d = await call('/auth/v1/token?grant_type=password', { body: { email, password } });
      return { userId: d.user.id, session: session(d) };
    },
    async refresh(refreshToken) {
      const d = await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: refreshToken } });
      return { userId: d.user.id, session: session(d) };
    },
    /** Verifie la signature et l'expiration d'un jeton d'acces. Retourne les "claims" ou null. */
    async verify(token) {
      if (!token) return null;
      try {
        const { alg } = decodeProtectedHeader(token);
        const opts = { issuer: `${base}/auth/v1`, audience: 'authenticated' };
        const { payload } = alg === 'HS256'
          ? await jwtVerify(token, new TextEncoder().encode(env.SUPABASE_JWT_SECRET || ''), opts)
          : await jwtVerify(token, jwks, opts);
        return payload;
      } catch {
        return null;
      }
    },
    async sendRecovery(email, redirectTo) {
      await call(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email } });
    },
    async generateRecoveryLink(email, redirectTo) {
      const d = await call('/auth/v1/admin/generate_link', { headers: adminHeaders, body: { type: 'recovery', email, redirect_to: redirectTo } });
      return d.action_link || (d.properties && d.properties.action_link);
    },
    async updateUser(userId, attrs) {
      await call(`/auth/v1/admin/users/${userId}`, { method: 'PUT', headers: adminHeaders, body: attrs });
    },
    async deleteUser(userId) {
      await call(`/auth/v1/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders });
    },

    // -------------------------------------------------------------- Storage
    async upload(path, bytes, contentType) {
      let res;
      try {
        res = await fetch(`${base}/storage/v1/object/images/${path}`, {
          method: 'POST',
          headers: { ...serviceAuth, 'Content-Type': contentType, 'x-upsert': 'false', 'cache-control': '604800' },
          body: bytes
        });
      } catch {
        throw new HttpError(502, 'Le stockage des images est injoignable.', 'STORAGE_UNAVAILABLE');
      }
      if (!res.ok) throw new HttpError(502, 'Le téléversement de l’image a échoué.', 'STORAGE_ERROR');
      return `${base}/storage/v1/object/public/images/${path}`;
    },
    async remove(path) {
      await fetch(`${base}/storage/v1/object/images`, {
        method: 'DELETE', headers: adminHeaders, body: JSON.stringify({ prefixes: [path] })
      }).catch(() => {});
    },
    /** Chemin de stockage a partir d'une URL publique de ce projet (sinon null). */
    pathFromUrl(url) {
      const prefix = `${base}/storage/v1/object/public/images/`;
      return url && url.startsWith(prefix) ? url.slice(prefix.length) : null;
    }
  };
}
