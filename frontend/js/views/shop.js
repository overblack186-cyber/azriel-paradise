// Pages boutique : accueil, fiche produit, recherche, favoris, panier,
// passage de commande, commandes, notifications, a propos.
import { get, post, put, del } from '../api.js';
import { state, emit, toggleFavorite, addToCart, guestCart, setGuestQuantity, refreshCartCount, refreshNotifications, loadCategories, loadInfo } from '../store.js';
import { html, raw, ic, esc, fcfa, fmtDate, safeImg, productImage, toast, toastError, pageHead, emptyState, busy, formData, showErrors, clearErrors, setTitle, confirmDialog } from '../ui.js';
import { categoryIcon, icon } from '../icons.js';
import { go } from '../router.js';
import { currentPrefs } from '../prefs.js';
import { contactSeller, verifiedBadge, sellerRow } from './community.js';

const sessionId = (() => {
  try {
    let s = localStorage.getItem('ap_sid');
    if (!s) { s = 'sid_' + crypto.getRandomValues(new Uint32Array(4)).join(''); localStorage.setItem('ap_sid', s); }
    return s;
  } catch { return null; }
})();

// --------------------------------------------------------- Carte produit
export function productCard(p, { eager = false } = {}) {
  const img = safeImg(p.image_url || (p.images && p.images[0] && p.images[0].url));
  const fav = state.favoriteIds.has(p.id);
  const out = !(p.stock > 0);
  return html`<article class="product-card">
    <a class="open" href="#/product/${p.id}" aria-label="${p.title}, ${fcfa(p.price)}">
      <div class="thumb">${img ? raw(productImage(img, { alt: p.title, eager, loading: eager ? 'eager' : 'lazy', sizes: '(max-width: 700px) calc(50vw - 24px), (max-width: 1100px) calc((100vw - 72px) / 3), 260px', width: 800, height: 800 })) : ic(categoryIcon(p))}</div>
      <div class="body">
        <h3>${p.title}</h3>
        <div class="price-row"><span class="price">${fcfa(p.price)}</span>${p.old_price ? html`<span class="old-price">${fcfa(p.old_price)}</span>` : ''}</div>
        <span class="small muted card-seller">${p.seller ? html`${p.seller.shopName} ${verifiedBadge(p.seller.verified)}` : 'Azriel Paradise'}</span>
      </div>
    </a>
    <div class="badges">${out ? html`<span class="badge out">Rupture</span>` : html`<span class="badge stock">En stock</span>`}${p.old_price || p.is_promo ? html`<span class="badge promo">Promo</span>` : ''}</div>
    <button class="fav-btn" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${p.title}">${ic('heart')}</button>
  </article>`;
}

// Bouton favori (delegation globale, toutes les pages)
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-fav]');
  if (!b) return;
  e.preventDefault();
  const id = Number(b.dataset.fav);
  try {
    const now = await toggleFavorite(id);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(x => {
      x.setAttribute('aria-pressed', String(now));
      x.setAttribute('aria-label', (now ? 'Retirer des favoris' : 'Ajouter aux favoris'));
    });
    toast(now ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
    const nav = document.querySelector('[data-nav="favorites"] .icon');
    if (nav) { nav.classList.remove('bump'); void nav.offsetWidth; nav.classList.add('bump'); }
    if (!now && location.hash.startsWith('#/favorites')) b.closest('.product-card, .line-item')?.remove();
  } catch (err) {
    if (err.needLogin) { toast(err.message, 'error'); go('#/login?next=' + encodeURIComponent(location.hash)); }
    else toastError(err);
  }
});

// --------------------------------------------------------------- Accueil
export async function home(view, params, query) {
  setTitle('Accueil');
  const cat = query.get('cat') || 'all';
  const sort = query.get('sort') || 'default';
  // Rendu immediat (squelette) : ne pas bloquer l'affichage sur les categories.
  view.innerHTML = String(html`
    <section class="hero">
      <h1>Azriel Paradise, <span class="hero-mark">votre passerelle</span> vers les meilleurs fournisseurs</h1>
      <p class="muted">Qualité premium • petites quantités • pour lancer ou développer votre business.</p>
    </section>
    <div class="filters" id="homeCats" aria-label="Catégories">
      <a class="chip ${cat === 'all' ? 'active' : ''}" href="#/">Tous</a>
      <a class="chip ${cat === 'promo' ? 'active' : ''}" href="#/?cat=promo">Promotions</a>
    </div>
    <div class="section-head">
      <h2 class="section-title">Nos produits</h2>
      <select class="input sort" id="sortSel" aria-label="Trier les produits">
        <option value="default">Trier par</option>
        <option value="price-asc" ${sort === 'price-asc' ? raw('selected') : ''}>Prix croissant</option>
        <option value="price-desc" ${sort === 'price-desc' ? raw('selected') : ''}>Prix décroissant</option>
        <option value="new" ${sort === 'new' ? raw('selected') : ''}>Nouveautés</option>
      </select>
    </div>
    <div id="productsGrid" class="grid">${Array.from({ length: 6 }, () => raw('<div class="skeleton"></div>'))}</div>`);
  view.querySelector('#sortSel').addEventListener('change', (e) => {
    const u = new URL(location.href);
    if (e.target.value === 'default') u.hash = cat === 'all' ? '#/' : `#/?cat=${cat}`;
    else u.hash = `#/?cat=${cat}&sort=${e.target.value}`;
    location.hash = u.hash;
  });
  const grid = view.querySelector('#productsGrid');
  const catsBox = view.querySelector('#homeCats');

  const catsPromise = loadCategories().then((cats) => {
    if (!catsBox || !cats.length) return;
    catsBox.innerHTML = String(html`
      <a class="chip ${cat === 'all' ? 'active' : ''}" href="#/">Tous</a>
      ${cats.map(c => html`<a class="chip ${cat === c.slug ? 'active' : ''}" href="#/?cat=${c.slug}">${c.name}</a>`)}
      <a class="chip ${cat === 'promo' ? 'active' : ''}" href="#/?cat=promo">Promotions</a>`);
  }).catch(() => { /* categories non bloquantes */ });

  const productsPromise = (async () => {
    try {
      const qs = cat === 'promo' ? '?promo=true' : (cat !== 'all' ? `?category=${encodeURIComponent(cat)}` : '');
      let { products } = await get(`/api/products${qs}`);
      if (sort === 'price-asc') products = [...products].sort((a, b) => a.price - b.price);
      if (sort === 'price-desc') products = [...products].sort((a, b) => b.price - a.price);
      if (sort === 'new') products = [...products].sort((a, b) => b.id - a.id);
      grid.innerHTML = products.length
        ? String(html`${products.map(productCard)}`)
        : String(emptyState({ iconName: 'bag', title: 'Aucun produit ici', text: 'Revenez bientôt ou explorez une autre catégorie.', action: html`<a class="btn primary" href="#/">Voir tout le catalogue</a>` }));
    } catch (e) {
      grid.innerHTML = String(emptyState({ iconName: 'info', title: 'Catalogue indisponible', text: e.message }));
    }
  })();
  await Promise.all([catsPromise, productsPromise]);
}

export function footer() {
  return html`<footer class="site-footer">
    <nav aria-label="Liens utiles"><a href="#/about">À propos</a><a href="#/help">Aide</a><a href="#/legal/terms">Conditions</a><a href="#/legal/privacy">Confidentialité</a><a href="#/legal/credits">Crédits photos</a></nav>
    Azriel Paradise © 2026 – Créé par Diakité Ismaël
  </footer>`;
}

// ---------------------------------------------------------- Fiche produit
export async function product(view, { id }) {
  let data;
  try { data = await get(`/api/products/item/${encodeURIComponent(id)}`); } catch (e) {
    view.innerHTML = String(html`${pageHead('Produit', '#/')}${emptyState({ iconName: 'bag', title: 'Produit introuvable', text: e.message, action: html`<a class="btn primary" href="#/">Retour au catalogue</a>` })}`);
    return;
  }
  const p = data.product;
  setTitle(p.title);
  post('/api/memory/viewed', { productTitle: p.title, sessionId }).catch(() => {});
  const imgs = (p.images || []).map(i => safeImg(i.url)).filter(Boolean);
  const maxQty = Math.max(1, Math.min(10, p.stock));
  const fav = state.favoriteIds.has(p.id);
  view.innerHTML = String(html`
    ${pageHead(p.title, '#/')}
    <div class="product-page">
      <div>
        <div class="gallery" id="gallery" tabindex="0" aria-label="Photos du produit">
          ${imgs.length ? imgs.map((src, i) => html`<img src="${src}" alt="${p.title} – photo ${i + 1}" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async" width="800" height="800">`) : html`<div class="thumb thumb-full">${ic(categoryIcon(p))}</div>`}
        </div>
        ${imgs.length > 1 ? html`<div class="gallery-dots" aria-hidden="true">${imgs.map((_, i) => html`<span class="${i === 0 ? 'on' : ''}"></span>`)}</div>` : ''}
      </div>
      <div class="stack">
        <div class="row"><span class="price price-lg">${fcfa(p.price)}</span>${p.old_price ? html`<span class="old-price">${fcfa(p.old_price)}</span>` : ''}
          <span class="spacer"></span>${p.stock > 0 ? html`<span class="badge stock">En stock (${p.stock})</span>` : html`<span class="badge out">Rupture de stock</span>`}</div>
        ${p.seller ? html`<div class="row"><span class="small muted">Vendu par</span> <a class="seller-link" href="#/boutique/${p.seller.id}">${ic('store')} ${p.seller.shopName}</a>${verifiedBadge(p.seller.verified)}${!state.user || state.user.id !== p.seller.id ? html`<button class="btn sm" type="button" id="contactSeller">${ic('chat')} Écrire au vendeur</button>` : ''}</div>` : html`<p class="small muted">Vendu par Azriel Paradise</p>`}
        <p class="product-desc">${p.description || 'Produit premium sourcé en Chine – qualité garantie.'}</p>
        <div class="row">
          <span class="label">Quantité</span>
          <div class="qty" role="group" aria-label="Quantité">
            <button type="button" data-q="-1" aria-label="Diminuer la quantité">−</button>
            <output id="qty" aria-live="polite">1</output>
            <button type="button" data-q="1" aria-label="Augmenter la quantité">+</button>
          </div>
        </div>
        <div class="row">
          <button class="btn primary grow-1" id="addCart" type="button" ${p.stock > 0 ? '' : raw('disabled')}>${ic('cart')} Ajouter au panier</button>
          <button class="icon-btn bordered icon-btn-lg" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${ic('heart')}</button>
        </div>
      </div>
    </div>
    ${data.related.length ? html`<h2 class="section-title">Produits recommandés</h2><div class="grid">${data.related.map(productCard)}</div>` : ''}`);

  let qty = 1;
  const out = view.querySelector('#qty');
  view.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => {
    qty = Math.max(1, Math.min(maxQty, qty + Number(b.dataset.q)));
    out.textContent = qty;
  }));
  view.querySelector('#contactSeller')?.addEventListener('click', () => contactSeller({ id: p.seller.id, shopName: p.seller.shopName }, p));
  const addBtn = view.querySelector('#addCart');
  addBtn.addEventListener('click', () => busy(addBtn, async () => {
    try {
      await addToCart(p.id, qty);
      toast('Produit ajouté au panier');
      const nav = document.querySelector('[data-nav="cart"] .icon');
      if (nav) { nav.classList.remove('bump'); void nav.offsetWidth; nav.classList.add('bump'); }
    } catch (e) { toastError(e); }
  }));
  const gal = view.querySelector('#gallery');
  const dots = view.querySelectorAll('.gallery-dots span');
  if (gal && dots.length) {
    gal.addEventListener('scroll', () => {
      const i = Math.round(gal.scrollLeft / gal.clientWidth);
      dots.forEach((d, j) => d.classList.toggle('on', i === j));
    }, { passive: true });
  }
}

// -------------------------------------------------------------- Recherche
export async function search(view, params, query) {
  setTitle('Recherche');
  const q = query.get('q') || '';
  view.innerHTML = String(html`
    ${pageHead('Recherche', '#/')}
    <form class="toolbar" role="search" id="searchForm">
      <label class="sr-only" for="q">Rechercher un produit</label>
      <input class="input" id="q" name="q" type="search" value="${q}" placeholder="Produit ou vendeur : iPhone, montre…" autocomplete="off" enterkeyhint="search">
      <button class="btn primary" type="submit">${ic('search')} Rechercher</button>
    </form>
    <div id="results"></div>`);
  const form = view.querySelector('#searchForm');
  const input = form.querySelector('#q');
  if (!q) input.focus();
  form.addEventListener('submit', (e) => { e.preventDefault(); go(`#/search?q=${encodeURIComponent(input.value.trim())}`); });
  const box = view.querySelector('#results');
  if (!q) {
    box.innerHTML = String(emptyState({ iconName: 'search', title: 'Que cherchez-vous ?', text: 'La recherche comprend les fautes de frappe et les synonymes (ex. « ifone », « basket »).' }));
    return;
  }
  try {
    const [r, sr] = await Promise.all([get(`/api/search?q=${encodeURIComponent(q)}${sessionId ? '&sessionId=' + sessionId : ''}`), get(`/api/sellers?q=${encodeURIComponent(q)}`).catch(() => ({ sellers: [] }))]);
    box.innerHTML = String(html`
      ${sr.sellers.length ? html`<h2 class="section-title">Vendeurs (${sr.sellers.length})</h2><div class="list">${sr.sellers.slice(0, 5).map(sellerRow)}</div>${sr.sellers.length > 5 ? html`<a class="link-btn" href="#/vendeurs?q=${encodeURIComponent(q)}">Voir tous les vendeurs</a>` : ''}<h2 class="section-title">Produits</h2>` : ''}
      ${r.correctedFrom ? html`<p class="muted">Résultats pour « ${r.effectiveQuery} » (au lieu de « ${q} »)</p>` : ''}
      <p class="muted small">${r.count} résultat(s)</p>
      ${r.results.length ? html`<div class="grid">${r.results.map(productCard)}</div>` : emptyState({ iconName: 'search', title: 'Aucun résultat', text: 'Essayez un autre mot ou parcourez les catégories.', action: html`<a class="btn" href="#/">Voir le catalogue</a>` })}`);
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Recherche indisponible', text: e.message })); }
}

// ---------------------------------------------------------------- Favoris
export async function favorites(view) {
  setTitle('Favoris');
  if (!state.user) {
    view.innerHTML = String(html`${pageHead('Mes favoris', '#/')}${emptyState({
      iconName: 'heart', title: 'Retrouvez vos coups de cœur', text: 'Connectez-vous pour enregistrer des favoris et les retrouver sur tous vos appareils.',
      action: html`<a class="btn primary" href="#/login?next=%23%2Ffavorites">Se connecter</a><a class="link-btn" href="#/register">Créer un compte</a>`
    })}`);
    return;
  }
  view.innerHTML = String(html`${pageHead('Mes favoris', '#/')}<div id="favBox"><div class="grid">${Array.from({ length: 4 }, () => raw('<div class="skeleton"></div>'))}</div></div>`);
  const box = view.querySelector('#favBox');
  try {
    const { products } = await get('/api/favorites');
    state.favoriteIds = new Set(products.map(p => p.id));
    emit();
    if (!products.length) {
      box.innerHTML = String(emptyState({
        iconName: 'heart', title: 'Aucun favori pour l’instant',
        text: 'Touchez le cœur sur un produit pour l’ajouter ici. Vos favoris sont synchronisés avec votre compte et vous êtes prévenu en cas de baisse de prix ou de retour en stock.',
        action: html`<a class="btn primary" href="#/">Découvrir les produits</a>`
      }));
      return;
    }
    box.innerHTML = String(html`<p class="muted small">${products.length} produit(s) enregistré(s) · synchronisés sur tous vos appareils</p>
      <div class="list">${products.map(p => html`<div class="line-item">
        <a href="#/product/${p.id}">${safeImg(p.image_url) ? html`<img src="${safeImg(p.image_url)}" alt="">` : html`<span class="ph"></span>`}</a>
        <div class="grow"><a class="title plain-link" href="#/product/${p.id}">${p.title}</a>
          <div><span class="price">${fcfa(p.price)}</span> ${p.available ? (p.stock > 0 ? '' : html`<span class="status cancelled">Rupture</span>`) : html`<span class="status cancelled">Indisponible</span>`}</div></div>
        ${p.available && p.stock > 0 ? html`<button class="btn sm primary" type="button" data-add="${p.id}">${ic('cart')}<span class="sr-only">Ajouter au panier</span></button>` : ''}
        <button class="remove-x" type="button" data-fav="${p.id}" aria-pressed="true" aria-label="Retirer ${p.title} des favoris">${ic('x')}</button>
      </div>`)}</div>`);
    box.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => busy(b, async () => {
      try { await addToCart(Number(b.dataset.add), 1); toast('Produit ajouté au panier'); } catch (e) { toastError(e); }
    })));
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Favoris indisponibles', text: e.message })); }
}

// ----------------------------------------------------------------- Panier
export async function cart(view) {
  setTitle('Panier');
  view.innerHTML = String(html`${pageHead('Mon panier', '#/')}<div id="cartBox"><div class="skeleton"></div></div>`);
  const box = view.querySelector('#cartBox');

  async function load() {
    let items;
    if (state.user) {
      items = (await get('/api/cart')).items;
    } else {
      const local = guestCart();
      items = (await Promise.all(local.map(async (i) => {
        try {
          const { product: p } = await get(`/api/products/item/${i.productId}`);
          return { productId: p.id, title: p.title, price: p.price, imageUrl: p.image_url, quantity: i.quantity, stock: p.stock, available: p.stock >= i.quantity, lineTotal: p.price * i.quantity };
        } catch { setGuestQuantity(i.productId, 0); return null; }
      }))).filter(Boolean);
    }
    renderCart(items);
  }

  function renderCart(items) {
    if (!items.length) {
      box.innerHTML = String(emptyState({ iconName: 'cart', title: 'Votre panier est vide', text: 'Ajoutez des produits depuis le catalogue.', action: html`<a class="btn primary" href="#/">Voir les produits</a>` }));
      return;
    }
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    box.innerHTML = String(html`<div class="split">
      <div class="list">${items.map(i => html`<div class="line-item">
        ${safeImg(i.imageUrl) ? html`<img src="${safeImg(i.imageUrl)}" alt="">` : html`<span class="ph"></span>`}
        <div class="grow">
          <a class="title plain-link" href="#/product/${i.productId}">${i.title}</a>
          <div class="price">${fcfa(i.price)}</div>
          ${!i.available ? html`<div class="small text-danger">Stock disponible : ${i.stock}</div>` : ''}
          <div class="qty mt-6" role="group" aria-label="Quantité de ${i.title}">
            <button type="button" data-set="${i.productId}" data-v="${i.quantity - 1}" aria-label="Diminuer" ${i.quantity <= 1 ? raw('disabled') : ''}>−</button>
            <output>${i.quantity}</output>
            <button type="button" data-set="${i.productId}" data-v="${i.quantity + 1}" aria-label="Augmenter" ${i.quantity >= Math.min(99, i.stock) ? raw('disabled') : ''}>+</button>
          </div>
        </div>
        <button class="remove-x" type="button" data-remove="${i.productId}" aria-label="Retirer ${i.title} du panier">${ic('x')}</button>
      </div>`)}</div>
      <div class="card sticky">
        <div class="summary-row"><span>Sous-total</span><strong>${fcfa(subtotal)}</strong></div>
        <p class="small muted">Les frais de livraison sont calculés à l’étape suivante selon le mode choisi.</p>
        ${state.user
          ? html`<a class="btn primary block" href="#/checkout">Passer à la caisse</a>`
          : html`<a class="btn primary block" href="#/login?next=%23%2Fcheckout">Se connecter pour commander</a><p class="small muted center">Votre panier sera conservé.</p>`}
      </div></div>`);
    box.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => change(Number(b.dataset.remove), 0, b)));
    box.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => change(Number(b.dataset.set), Number(b.dataset.v), b)));
  }

  async function change(productId, quantity, btn) {
    await busy(btn, async () => {
      try {
        if (!state.user) setGuestQuantity(productId, quantity);
        else if (quantity <= 0) await del(`/api/cart/items/${productId}`);
        else await put(`/api/cart/items/${productId}`, { quantity });
        if (quantity <= 0) toast('Produit retiré du panier');
        await refreshCartCount();
        await load();
      } catch (e) { toastError(e); }
    });
  }

  try { await load(); } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Panier indisponible', text: e.message })); }
}

// ------------------------------------------------------ Passage de commande
export async function checkout(view) {
  setTitle('Commande');
  if (!state.user) { go('#/login?next=%23%2Fcheckout'); return; }
  const [{ modes }, cartData, addrData] = await Promise.all([
    get('/api/orders/shipping-modes'), get('/api/cart'), get('/api/account/addresses').catch(() => ({ addresses: [] }))
  ]);
  if (!cartData.items.length) { go('#/cart'); return; }
  const u = state.user;
  const def = addrData.addresses.find(a => a.is_default);
  const idem = 'co_' + crypto.getRandomValues(new Uint32Array(3)).join('_');
  const preferred = u.preferredDelivery || '';
  view.innerHTML = String(html`
    ${pageHead('Finaliser la commande', '#/cart')}
    <div class="split">
      <form class="card" id="coForm" novalidate>
        ${addrData.addresses.length ? html`<div class="field"><label for="addrPick">Adresse enregistrée</label>
          <select id="addrPick"><option value="">— Saisir une autre adresse —</option>${addrData.addresses.map(a => html`<option value="${a.id}" ${a.is_default ? raw('selected') : ''}>${a.label} – ${a.line}, ${a.city}</option>`)}</select></div>` : ''}
        <div class="field"><label for="customerName">Nom complet</label><input id="customerName" name="customerName" autocomplete="name" required value="${def ? def.recipient : (u.name || '')}"></div>
        <div class="field"><label for="customerPhone">Numéro de téléphone (WhatsApp)</label><input id="customerPhone" name="customerPhone" type="tel" inputmode="tel" autocomplete="tel" required value="${def ? def.phone : (u.phone || '')}" placeholder="+225 01 02 03 04 05"></div>
        <div class="field"><label for="deliveryAddress">Adresse de livraison</label><input id="deliveryAddress" name="deliveryAddress" autocomplete="street-address" value="${def ? `${def.line}, ${def.city}` : ''}" placeholder="Quartier, rue, ville"></div>
        <div class="field"><label for="deliveryMode">Option de livraison</label>
          <select id="deliveryMode" name="deliveryMode" required>
            <option value="" ${preferred ? '' : raw('selected')} disabled>Choisir un mode de livraison</option>
            ${modes.map(m => html`<option value="${m.id}" ${preferred === m.id ? raw('selected') : ''}>${m.label}</option>`)}
          </select>
          <span class="hint">Avion Premium : 25 000 F/kg – téléphone 50 000 F – ordinateur 100 000 F · Avion Économique : 20 000 F/kg, objets du quotidien uniquement · Bateau Économique : 220–230 000 F/CBM (min 23 000 F) · Bateau Premium : 240 000 F/CBM (min 30 000 F).</span>
        </div>
        <div class="field"><label for="notes">Remarque (facultatif)</label><textarea id="notes" name="notes" maxlength="500"></textarea></div>
        <button class="btn success block" type="submit" id="confirmBtn">Confirmer la commande</button>
        <p class="small muted center">Le total est recalculé et vérifié par nos serveurs (prix, stock, livraison).</p>
      </form>
      <aside class="card sticky" aria-live="polite" id="quoteBox"></aside>
    </div>`);

  const form = view.querySelector('#coForm');
  const quoteBox = view.querySelector('#quoteBox');
  const addrMap = new Map(addrData.addresses.map(a => [String(a.id), a]));
  const pick = view.querySelector('#addrPick');
  if (pick) pick.addEventListener('change', () => {
    const a = addrMap.get(pick.value);
    if (!a) return;
    form.customerName.value = a.recipient; form.customerPhone.value = a.phone; form.deliveryAddress.value = `${a.line}, ${a.city}`;
  });

  async function refreshQuote() {
    const mode = form.deliveryMode.value;
    try {
      const r = await get(`/api/cart${mode ? '?deliveryMode=' + encodeURIComponent(mode) : ''}`);
      const qd = r.quote;
      quoteBox.innerHTML = String(html`<h2 class="section-title mt-0">Récapitulatif</h2>
        ${r.items.map(i => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.lineTotal)}</span></div>`)}
        <div class="summary-row"><span>Sous-total</span><strong>${fcfa(qd.subtotal)}</strong></div>
        <div class="summary-row"><span>Livraison</span><strong>${qd.shippingFee === null ? '—' : fcfa(qd.shippingFee)}</strong></div>
        ${qd.shippingError ? html`<div class="form-error">${qd.shippingError}</div>` : ''}
        <div class="summary-row total"><span>Total</span><span>${qd.total === null ? '—' : fcfa(qd.total)}</span></div>`);
      form.querySelector('#confirmBtn').disabled = !mode || !!qd.shippingError;
    } catch (e) { quoteBox.innerHTML = String(html`<div class="form-error">${e.message}</div>`); }
  }
  form.deliveryMode.addEventListener('change', refreshQuote);
  refreshQuote();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = form.querySelector('#confirmBtn');
    busy(btn, async () => {
      clearErrors(form);
      try {
        const body = formData(form);
        const r = await post('/api/orders', body, { headers: { 'Idempotency-Key': idem } });
        await refreshCartCount();
        await refreshNotifications();
        toast(`Commande ${r.order.reference} enregistrée`);
        go(`#/orders/${r.order.id}?new=1`);
      } catch (err) { showErrors(form, err); }
    });
  });
}

// --------------------------------------------------------------- Commandes
export async function orders(view) {
  setTitle('Mes commandes');
  if (!state.user) { go('#/login?next=%23%2Forders'); return; }
  view.innerHTML = String(html`${pageHead('Mes commandes', '#/account')}<div id="oBox"><div class="skeleton"></div></div>`);
  const box = view.querySelector('#oBox');
  try {
    const { orders: list } = await get('/api/orders');
    box.innerHTML = list.length ? String(html`<div class="list">${list.map(o => html`<a class="list-row" href="#/orders/${o.id}">
      <span class="lead">${ic('box')}</span>
      <span class="grow"><span class="title">${o.reference}</span><span class="sub sub-line">${fmtDate(o.created_at)} · ${o.item_count} article(s) · ${fcfa(o.total)}</span></span>
      <span class="status ${o.status}">${o.status_label}</span></a>`)}</div>`)
      : String(emptyState({ iconName: 'box', title: 'Aucune commande', text: 'Vos commandes et leur suivi apparaîtront ici.', action: html`<a class="btn primary" href="#/">Commencer mes achats</a>` }));
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Commandes indisponibles', text: e.message })); }
}

function receiptImageData(order, deliveryLabel) {
  const number = value => new Intl.NumberFormat('fr-FR').format(Number(value || 0)) + ' FCFA';
  const entries = [
    { text: 'AZRIEL PARADISE', size: 38, bold: true, color: '#34234f', gap: 18 },
    { text: 'REÇU DE COMMANDE', size: 25, bold: true, color: '#1f2937', gap: 12 },
    { text: `Commande : ${order.reference}`, size: 20, bold: true, color: '#334155', gap: 8 },
    { text: `Date : ${fmtDate(order.created_at)}`, size: 17, color: '#475569', gap: 8 },
    { text: `Client : ${order.customer_name}`, size: 18, color: '#334155', gap: 7 },
    { text: `Téléphone : ${order.customer_phone}`, size: 18, color: '#334155', gap: 7 },
    { text: `Livraison : ${deliveryLabel}`, size: 18, color: '#334155', gap: 18 },
    { text: 'ARTICLES', size: 18, bold: true, color: '#34234f', gap: 8 },
    ...order.items.map(item => ({ text: `${item.title} × ${item.quantity} — ${number(item.unit_price * item.quantity)}`, size: 17, color: '#334155', gap: 6 })),
    { text: `Sous-total : ${number(order.subtotal)}`, size: 18, color: '#334155', gap: 7 },
    { text: `Livraison : ${number(order.shipping_fee)}`, size: 18, color: '#334155', gap: 8 },
    { text: `TOTAL : ${number(order.total)}`, size: 23, bold: true, color: '#34234f', gap: 0 }
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  let ctx = canvas.getContext('2d');
  const maxWidth = 840;
  const lineHeight = entry => Math.ceil(entry.size * 1.55);
  const wrapped = entries.map(entry => {
    ctx.font = `${entry.bold ? '700 ' : ''}${entry.size}px Arial, sans-serif`;
    const words = entry.text.split(/\s+/);
    const lines = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) { lines.push(line); line = word; }
      else line = next;
    }
    if (line) lines.push(line);
    return { ...entry, lines };
  });
  const padding = 80;
  canvas.height = padding * 2 + wrapped.reduce((sum, entry) => sum + lineHeight(entry) * entry.lines.length + entry.gap, 0);
  ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8f7fb';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#6d4aa1';
  ctx.fillRect(0, 0, 14, canvas.height);
  let y = padding;
  for (const entry of wrapped) {
    ctx.font = `${entry.bold ? '700 ' : ''}${entry.size}px Arial, sans-serif`;
    ctx.fillStyle = entry.color;
    for (const line of entry.lines) {
      ctx.fillText(line, padding, y);
      y += lineHeight(entry);
    }
    y += entry.gap;
  }
  return canvas.toDataURL('image/png');
}

export async function orderDetail(view, { id }, query) {
  let o;
  try { o = (await get(`/api/orders/${encodeURIComponent(id)}`)).order; } catch (e) {
    view.innerHTML = String(html`${pageHead('Commande', '#/orders')}${emptyState({ iconName: 'box', title: 'Commande introuvable', text: e.message })}`);
    return;
  }
  setTitle(`Commande ${o.reference}`);
  const info = await loadInfo();
  const pay = await get('/api/payments/config').catch(() => ({ mode: 'manual', manual: {} }));
  const wa = (pay.manual && pay.manual.whatsappNumber) || info.supportWhatsapp;
  const deliveryLabel = { 'avion-premium': 'Avion Premium (Express) – 3 à 7 jours', 'avion-economique': 'Avion Économique – 10 à 30 jours', 'bateau-economique': 'Bateau Économique – 45 à 60 jours', 'bateau-premium': 'Bateau Premium – 30 à 45 jours' }[o.delivery_mode] || o.delivery_mode;
  const waText = encodeURIComponent(`Bonjour Azriel Paradise ! Commande ${o.reference}\nNom : ${o.customer_name}\nTéléphone : ${o.customer_phone}\nArticles : ${o.items.map(i => `${i.title} ×${i.quantity}`).join(', ')}\nLivraison : ${deliveryLabel}\nTotal : ${o.total} FCFA\nPreuve de paiement Wave jointe.`);
  view.innerHTML = String(html`
    ${pageHead(`Commande ${o.reference}`, '#/orders')}
    ${query.get('paiement') === 'ok' ? html`<div class="panel mb-12">Paiement transmis à Wave. Le statut se met à jour dès que Wave confirme le paiement à nos serveurs.</div>` : ''}
    <div class="split">
      <div class="stack">
        <div class="card">
          <div class="row"><span class="status ${o.status}">${o.status_label}</span><span class="spacer"></span><span class="small muted">${fmtDate(o.created_at)}</span></div>
          <h2 class="section-title">Reçu de commande</h2>
          <div class="summary-row"><span>N° de commande</span><strong>${o.reference}</strong></div>
          <div class="summary-row"><span>Nom</span><span>${o.customer_name}</span></div>
          <div class="summary-row"><span>Téléphone</span><span>${o.customer_phone}</span></div>
          ${o.delivery_address ? html`<div class="summary-row"><span>Adresse</span><span>${o.delivery_address}</span></div>` : ''}
          <div class="summary-row"><span>Livraison</span><span>${deliveryLabel}</span></div>
          <h3 class="section-title">Articles</h3>
          ${o.items.map(i => html`<div class="summary-row"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
          <div class="summary-row"><span>Sous-total</span><span>${fcfa(o.subtotal)}</span></div>
          <div class="summary-row"><span>Frais de livraison</span><span>${fcfa(o.shipping_fee)}</span></div>
          <div class="summary-row total"><span>Total à payer</span><span>${fcfa(o.total)}</span></div>
        </div>
        <div class="card"><h2 class="section-title mt-0">Suivi</h2>
          <ol class="timeline">${o.history.map(h => html`<li><strong>${({ pending_payment: 'En attente de paiement', paid: 'Payée', processing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' })[h.to_status] || h.to_status}</strong><div class="small muted">${fmtDate(h.created_at)}${h.note ? ' · ' + h.note : ''}</div></li>`)}</ol>
        </div>
      </div>
      <aside class="card sticky" id="payBox">
        ${o.status === 'pending_payment' ? html`
          <h2 class="section-title mt-0">Paiement via Wave</h2>
          ${pay.mode === 'api'
            ? html`<p class="muted">Vous allez être redirigé vers Wave pour payer ${fcfa(o.total)} en toute sécurité.</p><button class="btn primary block" id="payBtn" type="button">${ic('wave')} Payer avec Wave</button>`
            : html`<ol class="small steps">
                <li>Payez <strong>${fcfa(o.total)}</strong> via Wave avec le bouton ci-dessous.</li>
                <li>Faites une capture de ce reçu et de votre preuve de paiement Wave.</li>
                <li>Envoyez-les sur WhatsApp : votre commande sera validée après vérification.</li></ol>
              <button class="btn primary block" id="payBtn" type="button">${ic('wave')} Payer via Wave</button>
              ${wa ? html`<a id="sendProofBtn" class="btn whatsapp block mt-10" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, '')}?text=${esc(waText)}">${ic('chat')} Envoyer la preuve sur WhatsApp</a>` : ''}
              <p class="small muted">La commande passe à « Payée » uniquement après vérification du paiement par notre équipe.</p>`}
          <button class="btn danger block mt-10" id="cancelBtn" type="button">Annuler la commande</button>`
        : html`<h2 class="section-title mt-0">Paiement</h2><p>${o.payment_status === 'paid' ? html`Payée le ${fmtDate(o.paid_at)}.` : 'Aucun paiement attendu.'}</p>
          ${wa ? html`<a class="btn whatsapp block" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, '')}?text=${encodeURIComponent('Bonjour, question sur ma commande ' + o.reference)}">${ic('chat')} Contacter le support</a>` : ''}`}
      </aside>
    </div>`);

  const sendProofBtn = view.querySelector('#sendProofBtn');
  if (sendProofBtn) sendProofBtn.addEventListener('click', () => {
    try {
      const image = document.createElement('a');
      image.href = receiptImageData(o, deliveryLabel);
      image.download = `Azriel-Paradise-${String(o.reference).replace(/[^a-z0-9_-]/gi, '-')}.png`;
      image.hidden = true;
      document.body.appendChild(image);
      image.click();
      image.remove();
      toast('Reçu téléchargé. Dans WhatsApp, joins aussi la capture Wave avant l’envoi.');
    } catch {
      toast('Le reçu n’a pas pu être préparé. Tu peux joindre la capture Wave dans WhatsApp.', 'error');
    }
  });

  const payBtn = view.querySelector('#payBtn');
  if (payBtn) payBtn.addEventListener('click', () => busy(payBtn, async () => {
    try {
      const r = await post('/api/payments/wave/checkout', { orderId: o.id });
      if (r.mode === 'api' && r.launchUrl) { location.href = r.launchUrl; return; }
      if (r.payUrl) window.open(r.payUrl, '_blank', 'noopener');
      else toast('Le lien de paiement Wave n’est pas encore configuré. Contactez le support sur WhatsApp.', 'error', 7000);
    } catch (e) { toastError(e); }
  }));
  const cancelBtn = view.querySelector('#cancelBtn');
  if (cancelBtn) cancelBtn.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Annuler cette commande ?', message: 'Les articles seront remis en vente. Cette action est définitive.', confirmLabel: 'Annuler la commande', danger: true });
    if (!ok) return;
    busy(cancelBtn, async () => {
      try { await post(`/api/orders/${o.id}/cancel`); toast('Commande annulée'); orderDetail(view, { id }, query); } catch (e) { toastError(e); }
    });
  });
}

// ---------------------------------------------------------- Notifications
export async function notifications(view) {
  setTitle('Notifications');
  if (!state.user) { go('#/login?next=%23%2Fnotifications'); return; }
  view.innerHTML = String(html`${pageHead('Notifications', '#/account')}<div id="nBox"><div class="skeleton"></div></div>`);
  const box = view.querySelector('#nBox');
  try {
    const r = await get('/api/account/notifications');
    box.innerHTML = r.notifications.length ? String(html`<div class="list">${r.notifications.map(n => {
      const safeLink = n.link && n.link.startsWith('#/') ? n.link : null;
      const inner = html`<span class="lead">${ic(n.type === 'security' ? 'shield' : n.type.startsWith('order') ? 'box' : n.type.startsWith('favorite') ? 'heart' : 'bell')}</span>
        <span class="grow"><span class="title">${n.title}${!n.read_at ? html` <span class="status open">Nouveau</span>` : ''}</span>${n.body ? html`<span class="sub sub-line">${n.body}</span>` : ''}<span class="sub sub-line">${fmtDate(n.created_at)}</span></span>`;
      return safeLink ? html`<a class="list-row" href="${safeLink}">${inner}</a>` : html`<div class="list-row">${inner}</div>`;
    })}</div>`) : String(emptyState({ iconName: 'bell', title: 'Aucune notification', text: 'Suivi de commande, alertes de sécurité et alertes favoris apparaîtront ici.' }));
    if (r.unread) { await post('/api/account/notifications/read'); await refreshNotifications(); }
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Indisponible', text: e.message })); }
}

// ------------------------------------------------------------- A propos
export function about(view) {
  setTitle('À propos');
  view.innerHTML = String(html`${pageHead('À propos d’Azriel Paradise', '#/')}<div class="card narrow product-desc">
    <p>Azriel Paradise est votre passerelle privilégiée vers les meilleurs fournisseurs chinois. Fondée par Diakité Ismaël, notre mission est de démocratiser l’accès aux produits de qualité pour les revendeurs en Côte d’Ivoire et en Afrique.</p>
    <p>Nous sélectionnons rigoureusement nos partenaires pour vous garantir des produits authentiques et durables. Que vous soyez un revendeur débutant ou expérimenté, notre plateforme vous offre un accès direct à des fournisseurs fiables et testés.</p>
    <p><strong>Nos valeurs :</strong> transparence, qualité et accompagnement personnalisé.</p>
    <p><strong>Notre équipe :</strong> une petite équipe passionnée basée à Abidjan, disponible pour vous aider.</p>
  </div>${footer()}`);
}

export { sessionId, icon, esc, currentPrefs };
