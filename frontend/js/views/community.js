// Vendeurs : recherche, page boutique publique, messagerie acheteur <-> vendeur.
// Les droits (participant a la conversation, vendeur public...) sont verifies
// par le serveur ; l'interface ne fait qu'afficher.
import { get, post } from '../api.js';
import { state, refreshNotifications } from '../store.js';
import { html, ic, fmtDate, safeImg, toast, toastError, pageHead, emptyState, setTitle, openModal, busy, initials } from '../ui.js';
import { go } from '../router.js';
import { productCard } from './shop.js';

export const verifiedBadge = (on) => (on ? html`<span class="badge verified" title="Vendeur certifié par Azriel Paradise">${ic('check')} Certifié</span>` : '');

function shopLogo(s, cls = '') {
  if (s.team) return html`<span class="avatar team ${cls}">AP</span>`;
  const src = safeImg(s.logoUrl || s.image);
  return html`<span class="avatar ${cls}">${src ? html`<img src="${src}" alt="" loading="lazy" decoding="async" width="92" height="92">` : initials({ username: s.shopName || s.name || '?' })}</span>`;
}

export function sellerRow(s) {
  return html`<a class="list-row" href="#/boutique/${s.id}">${shopLogo(s, 'sm')}
    <span class="grow"><span class="title">${s.shopName} ${verifiedBadge(s.verified)}</span>
      <span class="sub sub-line">${s.productCount} produit(s)${s.description ? ' · ' + s.description.slice(0, 80) : ''}</span></span>
    <span class="chev">${ic('chev')}</span></a>`;
}

// ------------------------------------------------------- Liste des vendeurs
export async function sellersPage(view, params, query) {
  setTitle('Vendeurs');
  const q = query.get('q') || '';
  view.innerHTML = String(html`${pageHead('Vendeurs', '#/')}
    <form class="toolbar" role="search" id="sellerSearch">
      <label class="sr-only" for="sq">Rechercher un vendeur</label>
      <input class="input" id="sq" name="q" type="search" value="${q}" placeholder="Nom de boutique, vendeur…" autocomplete="off" enterkeyhint="search">
      <button class="btn primary" type="submit">${ic('search')} Rechercher</button>
    </form>
    <div id="sellerBox"><div class="skeleton"></div></div>`);
  const input = view.querySelector('#sq');
  view.querySelector('#sellerSearch').addEventListener('submit', (e) => { e.preventDefault(); go(`#/vendeurs?q=${encodeURIComponent(input.value.trim())}`); });
  const box = view.querySelector('#sellerBox');
  try {
    const { sellers } = await get(`/api/sellers${q ? '?q=' + encodeURIComponent(q) : ''}`);
    box.innerHTML = sellers.length ? String(html`<div class="list">${sellers.map(sellerRow)}</div>`)
      : String(emptyState({ iconName: 'store', title: q ? 'Aucun vendeur trouvé' : 'Aucun vendeur pour le moment', text: q ? 'Essayez un autre nom.' : 'Les boutiques validées par Azriel Paradise apparaîtront ici.' }));
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Indisponible', text: e.message })); }
}

// ------------------------------------------------------------ Page boutique
export async function shopPage(view, { id }) {
  view.innerHTML = String(html`${pageHead('Boutique', '#/vendeurs')}<div class="skeleton"></div>`);
  let r;
  try { r = await get(`/api/sellers/${encodeURIComponent(id)}`); } catch (e) {
    view.innerHTML = String(html`${pageHead('Boutique', '#/vendeurs')}${emptyState({ iconName: 'store', title: 'Boutique introuvable', text: e.message, action: html`<a class="btn" href="#/vendeurs">Voir les vendeurs</a>` })}`);
    return;
  }
  const s = r.seller;
  setTitle(s.shopName);
  const own = state.user && state.user.id === s.id;
  view.innerHTML = String(html`${pageHead(s.shopName, '#/vendeurs')}
    <div class="stack">
      <div class="card profile-head">${shopLogo(s, 'lg')}
        <div class="min-0"><div class="title name-lg">${s.shopName} ${verifiedBadge(s.verified)}</div>
          <div class="muted small">@${s.username} · vendeur depuis ${fmtDate(s.since, { time: false })}</div>
          ${s.description ? html`<p class="product-desc">${s.description}</p>` : ''}
          <div class="row mt-6">
            ${own ? html`<a class="btn" href="#/seller">${ic('store')} Gérer ma boutique</a><a class="btn primary" href="#/seller/product/new">${ic('plus')} Ajouter un produit</a>`
              : html`<button class="btn primary" type="button" id="contactBtn">${ic('chat')} Envoyer un message</button>`}
          </div></div></div>
      <h2 class="section-title">Produits (${r.products.length})</h2>
      ${r.products.length ? html`<div class="grid">${r.products.map(productCard)}</div>` : emptyState({ iconName: 'bag', title: 'Aucun produit publié', text: 'Ce vendeur n’a pas encore de produit en ligne.' })}
    </div>`);
  view.querySelector('#contactBtn')?.addEventListener('click', () => contactSeller(s));
}

/** Fenetre "Envoyer un message" vers un vendeur (depuis sa boutique ou une fiche produit). */
export function contactSeller(s, product = null) {
  if (!state.user) { toast('Connectez-vous pour écrire au vendeur.', 'error'); go('#/login?next=' + encodeURIComponent(location.hash)); return; }
  const m = openModal(html`<h2>Message à ${s.shopName}</h2>
    ${product ? html`<p class="muted small">À propos de : ${product.title}</p>` : ''}
    <form class="stack" novalidate>
      <div class="field"><label for="msgBody">Votre message</label><textarea id="msgBody" maxlength="2000" required placeholder="Bonjour, ce produit est-il disponible ?"></textarea></div>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button type="submit" class="btn primary">${ic('chat')} Envoyer</button></div>
    </form>`, { label: `Message à ${s.shopName}` });
  const form = m.el.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = m.el.querySelector('#msgBody').value.trim();
    if (!body) { m.el.querySelector('#msgBody').focus(); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const r = await post('/api/messages', { sellerId: s.id, body, ...(product ? { productId: product.id } : {}) });
        m.close();
        toast('Message envoyé');
        go(`#/messages/${r.conversationId}`);
      } catch (err) { toastError(err); }
    });
  });
}

// --------------------------------------------------------------- Messagerie
export async function inbox(view) {
  setTitle('Messages');
  if (!state.user) { go('#/login?next=%23%2Fmessages'); return; }
  view.innerHTML = String(html`${pageHead('Messages', '#/account')}<div id="convBox"><div class="skeleton"></div></div>`);
  const box = view.querySelector('#convBox');
  try {
    const { conversations } = await get('/api/messages');
    box.innerHTML = conversations.length ? String(html`<div class="list">${conversations.map(c => html`<a class="list-row" href="#/messages/${c.id}">
        ${shopLogo({ name: c.other.name, image: c.other.image, team: c.other.team }, 'sm')}
        <span class="grow"><span class="title">${c.other.name} ${verifiedBadge(c.other.verified)}${c.unread ? html` <span class="status open">${c.unread} nouveau(x)</span>` : ''}</span>
          <span class="sub sub-line">${c.role === 'seller' ? 'Client · ' : ''}${(c.lastMessage || '').replace(/^\[Produit : [^\]]*\]\n/, '').slice(0, 90)}</span>
          <span class="sub sub-line">${fmtDate(c.lastMessageAt)}</span></span>
        <span class="chev">${ic('chev')}</span></a>`)}</div>`)
      : String(emptyState({ iconName: 'chat', title: 'Aucune conversation', text: 'Trouvez un vendeur et écrivez-lui depuis sa boutique ou une fiche produit.', action: html`<a class="btn primary" href="#/vendeurs">Voir les vendeurs</a>` }));
  } catch (e) { box.innerHTML = String(emptyState({ iconName: 'info', title: 'Indisponible', text: e.message })); }
}

export async function thread(view, { id }) {
  setTitle('Conversation');
  if (!state.user) { go('#/login?next=' + encodeURIComponent(location.hash)); return; }
  let r;
  try { r = await get(`/api/messages/${encodeURIComponent(id)}`); } catch (e) {
    view.innerHTML = String(html`${pageHead('Conversation', '#/messages')}${emptyState({ iconName: 'chat', title: 'Conversation introuvable', text: e.message })}`);
    return;
  }
  const o = r.conversation.other;
  view.innerHTML = String(html`${pageHead(o.name, '#/messages')}
    <div class="narrow stack">
      ${o.team ? html`<p class="muted small">${ic('shield')} Conversation privée avec l’équipe Azriel Paradise. Nous vous répondons ici, sur la plateforme.</p>`
        : o.isShop ? html`<a class="btn sm" href="#/boutique/${o.id}">${ic('store')} Voir la boutique ${verifiedBadge(o.verified)}</a>` : html`<p class="muted small">Client de votre boutique</p>`}
      <p class="small muted">Pour votre sécurité, restez sur Azriel Paradise : ne payez jamais en dehors de la plateforme. L’équipe peut consulter les conversations en cas de signalement.</p>
      <div class="chat" id="chat" aria-live="polite">${r.messages.map(m => bubble(m))}</div>
      <form class="chat-form" id="chatForm" novalidate>
        <label class="sr-only" for="reply">Votre message</label>
        <textarea id="reply" class="input" maxlength="2000" rows="2" placeholder="Écrire un message…" required></textarea>
        <button class="btn primary" type="submit" aria-label="Envoyer">${ic('chat')} Envoyer</button>
      </form>
    </div>`);
  const chat = view.querySelector('#chat');
  chat.lastElementChild?.scrollIntoView({ block: 'end' });
  const form = view.querySelector('#chatForm');
  const input = form.querySelector('#reply');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = input.value.trim();
    if (!body) { input.focus(); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const { message } = await post(`/api/messages/${encodeURIComponent(id)}`, { body });
        chat.insertAdjacentHTML('beforeend', String(bubble({ mine: true, body: message.body, createdAt: message.created_at })));
        input.value = '';
        chat.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' });
      } catch (err) { toastError(err); }
    });
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  refreshNotifications();
}

// --------------------------------------------- Ecrire a l'equipe (support)
export async function contactTeam(view) {
  setTitle('Contacter l’équipe');
  if (!state.user) { go('#/login?next=%23%2Fcontact'); return; }
  if (state.user.role === 'admin') { go('#/admin?tab=messages'); return; }
  view.innerHTML = String(html`${pageHead('Écrire à l’équipe', '#/account')}
    <form class="card narrow stack" id="teamForm" novalidate>
      <p class="muted">Un problème avec une commande, un vendeur, un paiement ? Une question sur la certification ? Écrivez-nous : un administrateur vous répond ici, dans vos messages.</p>
      <div class="field"><label for="teamBody">Votre message</label><textarea id="teamBody" maxlength="2000" required></textarea></div>
      <button class="btn primary" type="submit">${ic('chat')} Envoyer à l’équipe</button>
    </form>`);
  const form = view.querySelector('#teamForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const body = form.querySelector('#teamBody').value.trim();
    if (!body) { form.querySelector('#teamBody').focus(); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const r = await post('/api/messages/support', { body });
        toast('Message envoyé à l’équipe');
        go(`#/messages/${r.conversationId}`);
      } catch (err) { toastError(err); }
    });
  });
}

/** Bulle de message ; `showAuthor` affiche le nom de l'auteur (vue moderation, equipe). */
export function bubble(m, showAuthor = false) {
  const product = /^\[Produit : ([^\]]*)\]\n/.exec(m.body);
  const text = product ? m.body.slice(product[0].length) : m.body;
  return html`<div class="bubble ${m.mine ? 'mine' : ''} ${m.team ? 'team' : ''}">
    ${(showAuthor || m.team) && m.author ? html`<span class="bubble-author">${m.author}</span>` : ''}
    ${product ? html`<span class="bubble-ref">${ic('bag')} ${product[1]}</span>` : ''}
    <span class="bubble-text">${text}</span><span class="bubble-time">${fmtDate(m.createdAt)}</span></div>`;
}
