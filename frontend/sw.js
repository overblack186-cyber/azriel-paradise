// Service worker d'Azriel Paradise : rend le site installable et garde une copie
// de l'interface (HTML, CSS, JS, icones) pour un demarrage rapide.
// Les appels /api/* ne sont JAMAIS mis en cache : prix, stock, commandes et
// messages viennent toujours du serveur.
const CACHE = 'ap-shell-v8';
const SHELL = ['/', '/index.html', '/css/app.css', '/js/app.bundle.js', '/js/boot-theme.js', '/img/favicon.svg', '/img/icon-192.png', '/manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  // Reseau d'abord (toujours la derniere version), copie locale si hors connexion.
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('/index.html') : undefined)))
  );
});
