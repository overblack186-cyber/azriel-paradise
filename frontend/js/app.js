// Point d'entree du frontend Azriel Paradise.
import { hydrateIcons, icon } from './icons.js';
import { onUnauthorized, post } from './api.js';
import { state, subscribe, loadSession, clearSession, loadCategories, refreshNotifications, loadInfo, hasShop } from './store.js';
import { initPrefs } from './prefs.js';
import { route, match, parseHash, go, back } from './router.js';
import { html, raw, safeImg, initials, toast, esc } from './ui.js';
import * as shop from './views/shop.js';
import * as auth from './views/auth.js';
import { settings } from './views/settings.js';
import { seller, sellerProduct } from './views/seller.js';
import { admin } from './views/admin.js';
import { legal } from './views/legal.js';
import * as community from './views/community.js';
import { initInstall, installButtonHtml } from './install.js';
import { OFFLINE } from './offline.js';

// ----------------------------------------------------------------- Routes
route('/', shop.home, { navKey: 'home' });
route('/product/:id', shop.product, { navKey: 'home' });
route('/search', shop.search, { navKey: 'home' });
route('/about', shop.about, { navKey: 'home' });
route('/favorites', shop.favorites, { navKey: 'favorites' });
route('/cart', shop.cart, { navKey: 'cart' });
route('/checkout', shop.checkout, { navKey: 'cart' });
route('/orders', shop.orders, { navKey: 'account' });
route('/orders/:id', shop.orderDetail, { navKey: 'account' });
route('/notifications', shop.notifications, { navKey: 'account' });
route('/login', auth.login, { navKey: 'account' });
route('/register', auth.register, { navKey: 'account' });
route('/forgot', auth.forgot, { navKey: 'account' });
route('/reset/:token', auth.reset, { navKey: 'account' });
route('/account', auth.account, { navKey: 'account' });
route('/settings', settings, { navKey: 'account' });
route('/settings/:section', settings, { navKey: 'account' });
route('/help', () => { go('#/settings/help'); }, { navKey: 'account' });
route('/seller', seller, { navKey: 'account' });
route('/seller/product/:id', sellerProduct, { navKey: 'account' });
route('/admin', admin, { navKey: 'account' });
route('/legal/:page', legal, { navKey: 'account' });
route('/vendeurs', community.sellersPage, { navKey: 'home' });
route('/boutique/:id', community.shopPage, { navKey: 'home' });
route('/messages', community.inbox, { navKey: 'account' });
route('/messages/:id', community.thread, { navKey: 'account' });
route('/contact', community.contactTeam, { navKey: 'account' });
route('/vendre', () => { go(hasShop(state.user) ? '#/seller/product/new' : state.user ? '#/settings/seller' : '#/login?next=%23%2Fvendre'); }, { navKey: 'sell' });

const view = document.getElementById('view');
let renderToken = 0;

// Indicateur de chargement (petit sac AP au centre) pendant le changement de page.
// Il n'apparait qu'au-dela de 150 ms : aucun clignotement sur les pages rapides.
const loader = document.getElementById('pageLoader');
let loaderTimer = null;
function startLoading() {
  clearTimeout(loaderTimer);
  loader.classList.remove('done');
  loaderTimer = setTimeout(() => loader.classList.add('on'), 150);
}
function stopLoading() {
  clearTimeout(loaderTimer);
  if (!loader.classList.contains('on')) return;
  loader.classList.add('done');
  loaderTimer = setTimeout(() => loader.classList.remove('on', 'done'), 350);
}

async function render() {
  const { path, query } = parseHash();
  const r = match(path);
  closeMenu();
  document.querySelectorAll('.modal').forEach(m => m.remove());
  document.body.style.overflow = '';
  const token = ++renderToken;
  // Barre du bas : element actif
  document.querySelectorAll('[data-nav]').forEach(a => {
    if (r && a.dataset.nav === r.navKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (!r) {
    stopLoading();
    view.innerHTML = String(html`<div class="empty-state"><h2>Page introuvable</h2><p>Cette adresse n’existe pas.</p><a class="btn primary" href="#/">Retour à l’accueil</a></div>`);
    return;
  }
  view.classList.remove('view-enter');
  void view.offsetWidth;
  view.classList.add('view-enter');
  startLoading();
  try {
    await r.handler(view, r.params, query);
  } catch (e) {
    if (token !== renderToken) return;
    console.error(e);
    view.innerHTML = String(html`<div class="empty-state"><h2>Un problème est survenu</h2><p>${e.message || 'Réessayez dans un instant.'}</p><a class="btn primary" href="#/">Accueil</a></div>`);
  }
  if (token !== renderToken) return;
  stopLoading();
  hydrateIcons(view);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  // Accessibilite : focus sur le contenu apres navigation (sauf premier affichage)
  if (rendered) view.focus({ preventScroll: true });
  rendered = true;
}
let rendered = false;

// Image introuvable (lien mort, fichier supprime) : remplacee par une icone
// sobre au lieu d'une image cassee.
document.addEventListener('error', (e) => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
  img.dataset.fallback = '1';
  const ph = document.createElement('span');
  ph.className = img.closest('.line-item') ? 'ph img-fallback' : 'img-fallback';
  ph.setAttribute('aria-hidden', 'true');
  ph.innerHTML = icon('bag');
  img.replaceWith(ph);
}, true);

// Boutons de retour (delegation)
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); back(b.dataset.back || '#/'); }
});

// ------------------------------------------------------------ Barre du bas
function updateChrome() {
  const count = document.getElementById('cartCount');
  count.hidden = !state.cartCount;
  count.textContent = state.cartCount > 99 ? '99+' : String(state.cartCount);
  document.getElementById('cartNav').setAttribute('aria-label', state.cartCount ? `Panier (${state.cartCount} article${state.cartCount > 1 ? 's' : ''})` : 'Panier');
  const nav = document.getElementById('profileNav');
  const iconBox = document.getElementById('profileNavIcon');
  const u = state.user;
  nav.setAttribute('aria-label', u ? `Profil de ${u.username}` : 'Profil – se connecter');
  nav.querySelector('.lbl').textContent = u ? 'Profil' : 'Connexion';
  if (u) {
    const src = safeImg(u.avatarUrl);
    iconBox.innerHTML = `<span class="avatar-mini">${src ? `<img src="${esc(src)}" alt="">` : esc(initials(u))}</span>`;
  } else {
    iconBox.innerHTML = icon('user');
  }
  document.getElementById('msgBtn').hidden = !u;
  // Bouton + (style TikTok) : ajouter un produit, visible pour les vendeurs approuves.
  document.getElementById('sellNav').hidden = !hasShop(u);
  const bell = document.getElementById('notifBtn');
  bell.hidden = !u;
  let dot = bell.querySelector('.dot-badge');
  if (state.unread) {
    if (!dot) { dot = document.createElement('span'); dot.className = 'dot-badge'; bell.appendChild(dot); }
    dot.textContent = state.unread > 9 ? '9+' : String(state.unread);
    bell.setAttribute('aria-label', `Notifications (${state.unread} non lues)`);
  } else {
    if (dot) dot.remove();
    bell.setAttribute('aria-label', 'Notifications');
  }
}
subscribe(updateChrome);

// ------------------------------------------------------------ Menu (panneau)
const sheet = document.getElementById('menuSheet');
const overlay = document.getElementById('overlay');
const menuBtn = document.getElementById('menuBtn');

async function openMenu() {
  const cats = await loadCategories();
  const wa = state.info && state.info.supportWhatsapp;
  document.getElementById('menuBody').innerHTML = String(html`<div class="list">
    <a class="list-row" href="#/">${raw(icon('home'))}<span class="grow title">Accueil</span></a>
    ${cats.map(c => html`<a class="list-row" href="#/?cat=${c.slug}"><span class="grow title">${c.name}</span><span class="chev">${raw(icon('chev'))}</span></a>`)}
    <a class="list-row" href="#/?cat=promo"><span class="grow title">Promotions</span><span class="chev">${raw(icon('chev'))}</span></a>
    <a class="list-row" href="#/vendeurs">${raw(icon('store'))}<span class="grow title">Vendeurs et boutiques</span><span class="chev">${raw(icon('chev'))}</span></a>
    ${state.user ? html`<a class="list-row" href="#/messages">${raw(icon('chat'))}<span class="grow title">Messages</span></a>` : ''}
    ${raw(installButtonHtml())}
    <a class="list-row" href="#/about"><span class="grow title">À propos</span></a>
    <a class="list-row" href="#/settings/help"><span class="grow title">Aide et assistance</span></a>
    ${wa ? html`<a class="list-row" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, '')}?text=${encodeURIComponent('Bonjour Azriel Paradise !')}"><span class="grow title">Contactez-nous sur WhatsApp</span></a>` : ''}
  </div>`);
  sheet.hidden = false;
  requestAnimationFrame(() => { sheet.classList.add('open'); overlay.classList.add('open'); });
  menuBtn.setAttribute('aria-expanded', 'true');
  setTimeout(() => sheet.querySelector('[data-close-sheet]').focus(), 50);
}
function closeMenu() {
  if (sheet.hidden) return;
  sheet.classList.remove('open');
  overlay.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');
  setTimeout(() => { if (!sheet.classList.contains('open')) sheet.hidden = true; }, 350);
}
menuBtn.addEventListener('click', openMenu);
overlay.addEventListener('click', closeMenu);
sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close-sheet]') || e.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

// Glisser le panneau vers le bas pour le fermer (tactile)
let startY = null;
sheet.addEventListener('touchstart', (e) => { if (sheet.querySelector('.sheet-body').scrollTop <= 0) startY = e.touches[0].clientY; }, { passive: true });
sheet.addEventListener('touchmove', (e) => {
  if (startY === null) return;
  const dy = e.touches[0].clientY - startY;
  if (dy > 0) sheet.style.transform = window.innerWidth >= 720 ? `translate(-50%, ${dy}px)` : `translateY(${dy}px)`;
}, { passive: true });
sheet.addEventListener('touchend', (e) => {
  if (startY === null) return;
  const dy = e.changedTouches[0].clientY - startY;
  sheet.style.transform = '';
  startY = null;
  if (dy > 90) closeMenu();
});

// ---------------------------------------------------------- Session expiree
onUnauthorized(() => {
  if (state.user) {
    clearSession();
    toast('Votre session a expiré. Reconnectez-vous.', 'error');
  }
});

// ------------------------------------------------------------- Demarrage
// Lien recu par e-mail (Supabase) : l'adresse contient des jetons dans l'ancre.
// - type=recovery : page "nouveau mot de passe" ;
// - confirmation d'inscription / connexion par lien : ouverture de la session.
// Les jetons sont immediatement retires de la barre d'adresse.
async function handleAuthRedirect() {
  const h = location.hash.replace(/^#\/?/, '');
  if (!/(^|&)(access_token|error_description)=/.test(h)) return;
  const p = new URLSearchParams(h);
  history.replaceState(null, '', location.pathname + location.search);
  if (p.get('error_description')) { toast(p.get('error_description').replace(/\+/g, ' '), 'error', 8000); location.hash = '#/login'; return; }
  const at = p.get('access_token');
  if (p.get('type') === 'recovery') { location.hash = `#/reset/${encodeURIComponent(at)}`; return; }
  try {
    await post('/api/auth/session', { accessToken: at, refreshToken: p.get('refresh_token') || '' });
    toast('Adresse e-mail confirmée : vous êtes connecté.');
    location.hash = '#/account';
  } catch (e) {
    toast(e.message, 'error', 8000);
    location.hash = '#/login';
  }
}

async function start() {
  if (OFFLINE) {
    // Bandeau permanent : le visiteur sait exactement ce qui fonctionne dans cet apercu.
    const b = document.createElement('div');
    b.className = 'offline-banner';
    b.setAttribute('role', 'note');
    b.innerHTML = `${icon('info')}<span><strong>Aperçu d’Azriel Paradise</strong> (fichier ouvert sans serveur) : catalogue, fiches produits, recherche, panier et réglages d’affichage fonctionnent. Comptes, commandes et administration sont disponibles sur la version en ligne.</span>`;
    document.body.insertBefore(b, document.getElementById('view'));
    document.body.classList.add('is-offline');
  }
  hydrateIcons(document);
  initPrefs();
  initInstall();
  // Ecran de demarrage "AP" de l'ancienne page : une fois par session, 1,2 s
  // maximum, jamais si les animations sont reduites. Independant du chargement.
  const splash = document.getElementById('splash');
  const root = document.documentElement;
  const reduce = root.dataset.motion === 'reduce' || (window.matchMedia('(prefers-reduced-motion: reduce)').matches && root.dataset.motion !== 'allow');
  let seen = false;
  try { seen = !!sessionStorage.getItem('ap_splash'); sessionStorage.setItem('ap_splash', '1'); } catch { /* ignore */ }
  if (reduce || seen) splash.remove();
  else setTimeout(() => { splash.classList.add('hidden'); setTimeout(() => splash.remove(), 800); }, 1200);

  await handleAuthRedirect();
  await Promise.all([loadSession(), loadInfo()]);
  initPrefs();
  updateChrome();
  window.addEventListener('hashchange', render);
  await render();
  refreshNotifications();
  // Polling notifications: intervalle plus long + pause hors onglet pour reduire la charge.
  setInterval(() => { if (state.user && document.visibilityState === 'visible') refreshNotifications().catch(() => {}); }, 120000);
  document.addEventListener('visibilitychange', () => {
    if (state.user && document.visibilityState === 'visible') refreshNotifications().catch(() => {});
  });
}

start();
