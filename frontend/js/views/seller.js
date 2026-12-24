// Espace vendeur (vendeurs approuves). Toutes les verifications de droits et
// de propriete sont faites par le serveur ; l'interface ne fait qu'afficher.
import { get, post, patch, del } from '../api.js';
import { state, loadCategories, hasShop } from '../store.js';
import { html, raw, ic, fcfa, fmtDate, safeImg, toast, toastError, busy, formData, showErrors, clearErrors, confirmDialog, pageHead, emptyState, setTitle } from '../ui.js';
import { go } from '../router.js';

const STATUS = { active: 'Publié', hidden: 'Masqué', blocked: 'Bloqué par l’administration', removed: 'Retiré' };

export async function seller(view, params, query) {
  setTitle('Espace vendeur');
  const u = state.user;
  if (!u) { go('#/login?next=%23%2Fseller'); return; }
  if (!hasShop(u)) { go('#/settings/seller'); return; }
  const tab = query.get('tab') || 'dashboard';
  view.innerHTML = String(html`${pageHead(u.shopName || 'Espace vendeur', '#/account')}
    ${u.shopClosed ? html`<div class="form-error">Votre boutique est fermée temporairement : vos produits sont masqués. <a href="#/settings/seller">Rouvrir</a></div>` : ''}
    <div class="tabs" role="tablist" aria-label="Espace vendeur">
      ${[['dashboard', 'Tableau de bord'], ['products', 'Mes produits'], ['orders', 'Commandes']].map(([k, l]) => html`<button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`)}
      <a class="btn sm" href="#/settings/seller">${ic('settings')} Boutique</a>
    </div>
    <div id="tabBody"><div class="skeleton"></div></div>`);
  view.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => go(`#/seller?tab=${b.dataset.tab}`)));
  const body = view.querySelector('#tabBody');
  try { await TABS[tab](body); } catch (e) { body.innerHTML = String(emptyState({ iconName: 'info', title: 'Chargement impossible', text: e.message })); }
}

const TABS = {
  async dashboard(body) {
    const { stats } = await get('/api/seller/dashboard');
    body.innerHTML = String(html`<div class="stats">
      <div class="stat"><div class="v">${stats.active_products}</div><div class="k">Produits publiés</div></div>
      <div class="stat"><div class="v">${stats.out_of_stock}</div><div class="k">En rupture</div></div>
      <div class="stat"><div class="v">${stats.hidden_products}</div><div class="k">Masqués / bloqués</div></div>
      <div class="stat"><div class="v">${stats.orders}</div><div class="k">Commandes</div></div>
      <div class="stat"><div class="v">${fcfa(stats.revenue_paid)}</div><div class="k">Ventes payées</div></div>
    </div>
    <div class="row mt-16"><a class="btn primary" href="#/seller/product/new">${ic('plus')} Ajouter un produit</a><a class="btn" href="#/seller?tab=orders">Voir les commandes</a></div>`);
  },

  async products(body) {
    const { products } = await get('/api/seller/products');
    if (!products.length) {
      body.innerHTML = String(emptyState({ iconName: 'box', title: 'Aucun produit', text: 'Publiez votre premier produit : il apparaîtra dans le catalogue.', action: html`<a class="btn primary" href="#/seller/product/new">${ic('plus')} Ajouter un produit</a>` }));
      return;
    }
    body.innerHTML = String(html`<div class="row mb-12"><a class="btn primary" href="#/seller/product/new">${ic('plus')} Ajouter un produit</a></div>
      <div class="list">${products.map(p => html`<div class="line-item">
        ${safeImg(p.image_url) ? html`<img src="${safeImg(p.image_url)}" alt="" loading="lazy" decoding="async" width="72" height="72">` : html`<span class="ph"></span>`}
        <div class="grow"><div class="title">${p.title}</div><div class="small"><span class="price">${fcfa(p.price)}</span> · stock ${p.stock}</div><span class="status ${p.status}">${STATUS[p.status]}</span></div>
        <a class="btn sm" href="#/seller/product/${p.id}">${ic('edit')}<span class="sr-only">Modifier ${p.title}</span></a>
        <button class="remove-x" type="button" data-remove="${p.id}" aria-label="Retirer ${p.title} du catalogue">${ic('trash')}</button>
      </div>`)}</div>`);
    body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Retirer ce produit ?', message: 'Il disparaîtra du catalogue. Les commandes passées restent consultables.', confirmLabel: 'Retirer', danger: true });
      if (ok) busy(b, async () => { try { await del(`/api/seller/products/${b.dataset.remove}`); toast('Produit retiré'); TABS.products(body); } catch (e) { toastError(e); } });
    }));
  },

  async orders(body) {
    const { orders } = await get('/api/seller/orders');
    body.innerHTML = orders.length ? String(html`<div class="stack">${orders.map(o => html`<div class="card">
        <div class="row"><strong>${o.reference}</strong><span class="status ${o.status}">${o.status_label}</span><span class="spacer"></span><span class="small muted">${fmtDate(o.created_at)}</span></div>
        ${o.items.map(i => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
        <div class="summary-row"><span>Votre part</span><strong>${fcfa(o.seller_total)}</strong></div>
        ${o.customer_name ? html`<p class="small">Client : ${o.customer_name} · ${o.customer_phone}${o.delivery_address ? ' · ' + o.delivery_address : ''}</p>` : html`<p class="small muted">Coordonnées du client visibles après confirmation du paiement.</p>`}
      </div>`)}</div>`)
      : String(emptyState({ iconName: 'box', title: 'Aucune commande', text: 'Les commandes contenant vos produits apparaîtront ici.' }));
  }
};

// ------------------------------------------------------ Formulaire produit
export async function sellerProduct(view, { id }) {
  if (!hasShop(state.user)) { go('#/seller'); return; }
  const isNew = id === 'new';
  const cats = await loadCategories();
  let p = { subcategory: 'ordinary', stock: 1, status: 'active' };
  if (!isNew) {
    const { products } = await get('/api/seller/products');
    p = products.find(x => String(x.id) === String(id));
    if (!p) { view.innerHTML = String(html`${pageHead('Produit', '#/seller?tab=products')}${emptyState({ iconName: 'box', title: 'Produit introuvable', text: 'Ce produit n’existe pas ou ne vous appartient pas.' })}`); return; }
  }
  setTitle(isNew ? 'Nouveau produit' : p.title);
  view.innerHTML = String(html`${pageHead(isNew ? 'Nouveau produit' : 'Modifier le produit', '#/seller?tab=products')}
    <div class="split">
      <form class="card" id="pForm" novalidate>
        ${p.status === 'blocked' ? html`<div class="form-error">Ce produit a été bloqué par l’administration et n’est pas visible.</div>` : ''}
        <div class="field"><label for="title">Titre</label><input id="title" name="title" required minlength="3" maxlength="120" value="${p.title || ''}"></div>
        <div class="form-grid two">
          <div class="field"><label for="category">Catégorie</label><select id="category" name="category" required>${cats.map(c => html`<option value="${c.slug}" ${p.category === c.slug ? raw('selected') : ''}>${c.name}</option>`)}</select></div>
          <div class="field"><label for="subcategory">Type (calcul de la livraison)</label><select id="subcategory" name="subcategory">
            ${[['ordinary', 'Objet ordinaire'], ['phone', 'Téléphone'], ['computer', 'Ordinateur / tablette'], ['restricted', 'Article sensible (montre, audio…)']].map(([v, l]) => html`<option value="${v}" ${p.subcategory === v ? raw('selected') : ''}>${l}</option>`)}</select></div>
          <div class="field"><label for="brand">Marque</label><input id="brand" name="brand" maxlength="60" value="${p.brand || ''}"></div>
          <div class="field"><label for="price">Prix (FCFA)</label><input id="price" name="price" type="number" inputmode="numeric" min="100" required value="${p.price || ''}"></div>
          <div class="field"><label for="old_price">Ancien prix (promotion, facultatif)</label><input id="old_price" name="old_price" type="number" inputmode="numeric" min="100" value="${p.old_price || ''}"></div>
          <div class="field"><label for="stock">Stock disponible</label><input id="stock" name="stock" type="number" inputmode="numeric" min="0" required value="${p.stock ?? 0}"></div>
        </div>
        <div class="field"><label for="description">Description</label><textarea id="description" name="description" maxlength="4000">${p.description || ''}</textarea></div>
        <fieldset class="panel mb-14"><legend class="small muted">Poids et dimensions (frais de livraison)</legend>
          <div class="form-grid two">
            <div class="field"><label for="weight">Poids (kg)</label><input id="weight" name="weight" type="number" step="0.01" min="0" value="${p.weight || ''}"></div>
            <div class="field"><label for="length">Longueur (cm)</label><input id="length" name="length" type="number" step="0.1" min="0" value="${p.length || ''}"></div>
            <div class="field"><label for="width">Largeur (cm)</label><input id="width" name="width" type="number" step="0.1" min="0" value="${p.width || ''}"></div>
            <div class="field"><label for="height">Hauteur (cm)</label><input id="height" name="height" type="number" step="0.1" min="0" value="${p.height || ''}"></div>
          </div></fieldset>
        <label class="row mb-14"><input type="checkbox" name="published" ${p.status === 'active' ? raw('checked') : ''} ${p.status === 'blocked' ? raw('disabled') : ''}> Publié dans le catalogue</label>
        <button class="btn primary block" type="submit">${isNew ? 'Créer le produit' : 'Enregistrer'}</button>
      </form>
      <div class="card sticky">
        <h2 class="section-title mt-0">Photos</h2>
        ${isNew ? html`<p class="muted small">Enregistrez d’abord le produit pour ajouter des photos.</p>` : html`
          <div class="grid" id="imgs">${(p.images || []).map(img => html`<div class="product-card"><div class="thumb"><img src="${safeImg(img.url)}" alt="" loading="lazy" decoding="async" width="400" height="400"></div>
            ${img.id ? html`<button class="fav-btn" type="button" data-img="${img.id}" aria-label="Supprimer cette photo">${ic('x')}</button>` : ''}</div>`)}</div>
          <label class="btn block mt-12" for="imgFile">${ic('camera')} Ajouter des photos</label>
          <input id="imgFile" type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only">
          <p class="hint">JPEG, PNG ou WebP · 5 Mo maximum par photo · 8 photos par produit. La première photo est l’image principale.</p>`}
      </div>
    </div>`);

  const form = view.querySelector('#pForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(form.querySelector('[type=submit]'), async () => {
      clearErrors(form);
      const d = formData(form);
      const body = {
        title: d.title, category: d.category, subcategory: d.subcategory, brand: d.brand || undefined,
        price: Number(d.price), stock: Number(d.stock), description: d.description || undefined,
        old_price: d.old_price ? Number(d.old_price) : undefined,
        weight: d.weight ? Number(d.weight) : 0, length: d.length ? Number(d.length) : 0,
        width: d.width ? Number(d.width) : 0, height: d.height ? Number(d.height) : 0
      };
      if (p.status !== 'blocked') body.status = d.published ? 'active' : 'hidden';
      try {
        const r = isNew ? await post('/api/seller/products', body) : await patch(`/api/seller/products/${p.id}`, body);
        toast(isNew ? 'Produit créé' : 'Produit enregistré');
        if (isNew) go(`#/seller/product/${r.product.id}`);
      } catch (err) { showErrors(form, err); }
    });
  });

  const file = view.querySelector('#imgFile');
  if (file) file.addEventListener('change', async () => {
    if (!file.files.length) return;
    const fd = new FormData();
    [...file.files].slice(0, 5).forEach(f => fd.append('images', f));
    try { await post(`/api/seller/products/${p.id}/images`, fd); toast('Photos ajoutées'); sellerProduct(view, { id }); } catch (e) { toastError(e); }
  });
  view.querySelectorAll('[data-img]').forEach(b => b.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Supprimer cette photo ?', message: 'Elle sera retirée de la fiche produit.', confirmLabel: 'Supprimer', danger: true });
    if (ok) { try { await del(`/api/seller/products/${p.id}/images/${b.dataset.img}`); toast('Photo supprimée'); sellerProduct(view, { id }); } catch (e) { toastError(e); } }
  }));
}
