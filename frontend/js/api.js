// Client HTTP de l'API Azriel Paradise.
// - Cookie de session HttpOnly envoye automatiquement (meme origine).
// - Toute erreur serveur leve une ApiError : l'interface n'affiche JAMAIS
//   une reussite si le serveur a refuse l'operation.

export class ApiError extends Error {
  constructor(status, body) {
    super((body && body.error) || (status === 0 ? 'Connexion au serveur impossible. Vérifiez votre réseau.' : `Erreur ${status}`));
    this.status = status;
    this.code = body && body.code;
    this.fields = (body && body.fields) || null;
  }
}

const listeners = new Set();
/** Notifie l'application quand la session a expire (401 sur une route privee). */
export function onUnauthorized(fn) { listeners.add(fn); }

import { OFFLINE, offlineRequest } from './offline.js';

export async function api(method, url, body, { headers = {}, raw = false } = {}) {
  // Fichier ouvert sans serveur : seules les lectures publiques repondent (voir offline.js).
  if (OFFLINE) {
    const r = offlineRequest(method, url);
    if (r.status >= 400) throw new ApiError(r.status, r.body);
    if (raw) throw new ApiError(503, { error: 'Indisponible en mode aperçu.' });
    return r.body;
  }
  const opts = { method, headers: { Accept: 'application/json', ...headers }, credentials: 'same-origin' };
  if (body instanceof FormData) {
    opts.body = body;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, opts);
  } catch {
    throw new ApiError(0, null);
  }
  if (raw) return res;
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok || (data && data.ok === false)) {
    if (res.status === 401 && !url.startsWith('/api/auth/')) listeners.forEach(fn => fn());
    throw new ApiError(res.status, data);
  }
  return data || {};
}

export const get = (url, o) => api('GET', url, undefined, o);
export const post = (url, b, o) => api('POST', url, b ?? {}, o);
export const put = (url, b, o) => api('PUT', url, b ?? {}, o);
export const patch = (url, b, o) => api('PATCH', url, b ?? {}, o);
export const del = (url, b, o) => api('DELETE', url, b, o);
