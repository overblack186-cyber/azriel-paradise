// Routeur par ancre (#/chemin). Le bouton "Retour" du navigateur et les
// boutons de retour de l'interface fonctionnent via l'historique natif.
const routes = [];

/** Declare une route : "/product/:id" -> handler({ id }, query). */
export function route(pattern, handler, { navKey = null } = {}) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  routes.push({ re, keys, handler, navKey });
}

export function parseHash() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  return { path: path || '/', query: new URLSearchParams(qs || '') };
}

export function match(path) {
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { ...r, params };
    }
  }
  return null;
}

export function go(hash) {
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

let depth = 0;
window.addEventListener('hashchange', () => { depth += 1; });

/** Retour a la page precedente, ou a `fallback` si l'on arrive directement sur la page. */
export function back(fallback = '#/') {
  if (depth > 0 && history.length > 1) { depth -= 2; history.back(); }
  else go(fallback);
}
