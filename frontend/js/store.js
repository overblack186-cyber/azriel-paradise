// Etat partage de l'application (utilisateur, preferences, favoris, panier).
// La source de verite est le SERVEUR : cet etat n'est qu'un reflet local,
// mis a jour apres chaque reponse reussie de l'API.
import { get, post, del, put } from './api.js';

export const state = {
  user: null,
  prefs: null,
  favoriteIds: new Set(),
  cartCount: 0,
  unread: 0,
  info: null,
  categories: [],
  ready: false
};

const subs = new Set();
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export const emit = () => subs.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } });

// ------------------------------------------------- Panier visiteur (local)
const GUEST_CART = 'ap_guest_cart';
export function guestCart() {
  try { return JSON.parse(localStorage.getItem(GUEST_CART) || '[]').filter(i => Number.isInteger(i.productId) && i.quantity > 0); } catch { return []; }
}
function saveGuestCart(items) {
  try { localStorage.setItem(GUEST_CART, JSON.stringify(items)); } catch { /* stockage indisponible */ }
}
export function setGuestQuantity(productId, quantity) {
  const items = guestCart().filter(i => i.productId !== productId);
  if (quantity > 0) items.push({ productId, quantity: Math.min(99, quantity) });
  saveGuestCart(items);
  state.cartCount = items.reduce((s, i) => s + i.quantity, 0);
  emit();
}

// --------------------------------------------------------------- Session
export async function loadSession() {
  try {
    const me = await get('/api/auth/me');
    applyMe(me);
  } catch {
    state.user = null;
  }
  await refreshCartCount();
  state.ready = true;
  emit();
}

export function applyMe(me) {
  state.user = me.user || null;
  if (me.preferences) state.prefs = me.preferences;
  state.favoriteIds = new Set(me.favoriteIds || []);
  emit();
}

export async function afterLogin(me) {
  applyMe(me);
  // Fusion du panier visiteur dans le panier du compte.
  const items = guestCart();
  if (items.length) {
    try { await post('/api/cart/merge', { items }); saveGuestCart([]); } catch { /* conserve localement */ }
  }
  await refreshCartCount();
  await refreshNotifications();
}

export function clearSession() {
  state.user = null;
  state.favoriteIds = new Set();
  state.unread = 0;
  state.cartCount = guestCart().reduce((s, i) => s + i.quantity, 0);
  emit();
}

export async function refreshCartCount() {
  if (!state.user) {
    state.cartCount = guestCart().reduce((s, i) => s + i.quantity, 0);
  } else {
    try { state.cartCount = (await get('/api/cart')).count; } catch { /* garde la valeur */ }
  }
  emit();
}

export async function refreshNotifications() {
  if (!state.user) { state.unread = 0; emit(); return; }
  try { state.unread = (await get('/api/account/notifications')).unread; } catch { /* ignore */ }
  emit();
}

// --------------------------------------------------------------- Favoris
/** Ajoute/retire un favori cote serveur. Leve une erreur si non connecte ou refuse. */
export async function toggleFavorite(productId) {
  if (!state.user) { const e = new Error('Connectez-vous pour enregistrer vos favoris.'); e.needLogin = true; throw e; }
  const isFav = state.favoriteIds.has(productId);
  const r = isFav ? await del(`/api/favorites/${productId}`) : await post('/api/favorites', { productId });
  state.favoriteIds = new Set(r.ids);
  emit();
  return !isFav;
}

// ---------------------------------------------------------------- Panier
export async function addToCart(productId, quantity = 1) {
  if (!state.user) {
    const current = guestCart().find(i => i.productId === productId);
    setGuestQuantity(productId, (current ? current.quantity : 0) + quantity);
    return;
  }
  const r = await post('/api/cart/items', { productId, quantity });
  state.cartCount = r.count;
  emit();
}

export async function loadInfo() {
  if (state.info) return state.info;
  try { state.info = await get('/api/info'); } catch { state.info = { features: {} }; }
  return state.info;
}

export async function loadCategories({ force = false } = {}) {
  if (!force && state.categories.length) return state.categories;
  try { state.categories = (await get('/api/products/categories')).categories || []; } catch { /* garder l'ancien cache */ }
  return state.categories;
}

export { put };

/** Le compte tient une boutique validee (vendeur, ou administrateur qui vend aussi). */
export const hasShop = (u) => !!(u && u.sellerStatus === 'approved' && (u.role === 'seller' || u.role === 'admin'));
