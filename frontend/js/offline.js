// Mode apercu : actif uniquement quand le site est ouvert directement depuis
// un fichier (double-clic sur "Azriel Paradise.html"), donc sans serveur.
//
// Ce mode ne simule RIEN :
//  - il affiche le vrai catalogue de base (genere depuis backend/db/catalogSeed.js) ;
//  - le panier visiteur et les reglages d'affichage restent dans ce navigateur,
//    comme sur le site en ligne pour un visiteur non connecte ;
//  - tout ce qui exige le serveur (comptes, connexion, favoris, commandes,
//    paiement, administration, espace vendeur) est refuse avec un message clair.
import { CATALOG } from './catalog-data.js';

// Aussi activable par ?apercu dans l'adresse (hebergement statique sans backend).
export const OFFLINE = typeof location !== 'undefined' && (location.protocol === 'file:' || new URLSearchParams(location.search).has('apercu'));

export const OFFLINE_MESSAGE = 'Mode aperçu : cette fonction (comptes, connexion, favoris, commandes, paiement, administration) nécessite la version en ligne d’Azriel Paradise.';

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function publicProducts() {
  return CATALOG.products;
}

/** Retourne { status, body } comme le ferait le serveur, pour les seules lectures publiques. */
export function offlineRequest(method, url) {
  const u = new URL(url, 'http://apercu.local');
  const path = u.pathname;
  const q = u.searchParams;
  if (method === 'GET') {
    if (path === '/api/auth/me') return { status: 200, body: { ok: true, user: null } };
    if (path === '/api/info') {
      return { status: 200, body: { ok: true, version: CATALOG.version, supportWhatsapp: CATALOG.supportWhatsapp, supportEmail: null, offline: true,
        features: { emailReset: false, waveApi: false, twoFactor: false, pushNotifications: false, emailNotifications: false, savedPaymentMethods: false }, languages: ['fr'], currencies: ['XOF'], country: 'CI' } };
    }
    if (path === '/api/products/categories') return { status: 200, body: { categories: CATALOG.categories } };
    if (path === '/api/products') {
      let products = publicProducts();
      const cat = q.get('category');
      if (cat && cat !== 'all') products = products.filter(p => p.category === cat);
      if (q.get('promo') === 'true') products = products.filter(p => p.is_promo || p.old_price);
      return { status: 200, body: { products } };
    }
    const item = path.match(/^\/api\/products\/item\/(\d+)$/);
    if (item) {
      const product = publicProducts().find(p => p.id === Number(item[1]));
      if (!product) return { status: 404, body: { ok: false, error: 'Produit introuvable.' } };
      const related = publicProducts().filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
      return { status: 200, body: { product, related } };
    }
    if (path === '/api/search') {
      const terms = norm(q.get('q')).split(/\s+/).filter(Boolean);
      const results = publicProducts().filter(p => {
        const hay = norm(`${p.title} ${p.brand} ${p.category} ${p.description}`);
        return terms.every(t => hay.includes(t));
      });
      return { status: 200, body: { results, count: results.length, correctedFrom: null, effectiveQuery: q.get('q') } };
    }
    if (path === '/api/orders/shipping-modes') return { status: 200, body: { ok: true, modes: CATALOG.shippingModes } };
    if (path === '/api/payments/config') return { status: 200, body: { ok: true, mode: 'manual', manual: { payUrl: null, whatsappNumber: CATALOG.supportWhatsapp } } };
  }
  // Consultation d'un produit : rien a enregistrer sans serveur.
  if (method === 'POST' && path === '/api/memory/viewed') return { status: 200, body: { ok: true, skipped: true } };
  if (method === 'POST' && path === '/api/auth/logout') return { status: 200, body: { ok: true } };
  return { status: 503, body: { ok: false, code: 'OFFLINE_PREVIEW', error: OFFLINE_MESSAGE } };
}
