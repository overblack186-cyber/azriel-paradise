// Tableau de bord d'administration. Masquer cet ecran aux non-admins n'est
// qu'un confort : CHAQUE appel /api/admin/* est controle par le serveur.
import { get, post, patch, del } from '../api.js';
import { state, loadCategories } from '../store.js';
import { html, raw, ic, fcfa, fmtDate, safeImg, toast, toastError, busy, formData, showErrors, clearErrors, confirmDialog, openModal, pageHead, emptyState, setTitle } from '../ui.js';
import { go } from '../router.js';
import { bubble } from './community.js';

const ROLE = { buyer: 'Acheteur', seller: 'Vendeur', admin: 'Administrateur' };
const USTATUS = { active: 'Actif', suspended: 'Suspendu', banned: 'Banni' };
const SELLER = { none: '—', pending: 'Demande en attente', approved: 'Approuvé', rejected: 'Refusé', revoked: 'Retiré' };
const PSTATUS = { active: 'Publié', hidden: 'Masqué', blocked: 'Bloqué', removed: 'Retiré' };
const OSTATUS = { pending_payment: 'En attente de paiement', paid: 'Payée', processing: 'En préparation', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée' };
const NEXT = { paid: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], pending_payment: ['cancelled'] };

const TABS = [['overview', 'Vue d’ensemble'], ['users', 'Utilisateurs'], ['products', 'Produits'], ['messages', 'Messages'], ['orders', 'Commandes'], ['categories', 'Catégories'], ['reports', 'Signalements'], ['payments', 'Paiements'], ['logs', 'Journal']];

export async function admin(view, params, query) {
  setTitle('Administration');
  if (!state.user) { go('#/login?next=%23%2Fadmin'); return; }
  if (state.user.role !== 'admin') {
    view.innerHTML = String(html`${pageHead('Administration', '#/')}${emptyState({ iconName: 'lock', title: 'Accès réservé', text: 'Cet espace est réservé aux administrateurs.' })}`);
    return;
  }
  const tab = TABS.some(([k]) => k === query.get('tab')) ? query.get('tab') : 'overview';
  view.innerHTML = String(html`${pageHead('Administration', '#/account')}
    <div class="tabs" role="tablist" aria-label="Administration">${TABS.map(([k, l]) => html`<button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`)}</div>
    <div id="tabBody"><div class="skeleton"></div></div>`);
  view.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => go(`#/admin?tab=${b.dataset.tab}`)));
  const active = view.querySelector('[aria-selected="true"]');
  if (active) active.scrollIntoView({ block: 'nearest', inline: 'center' });
  const body = view.querySelector('#tabBody');
  try { await RENDER[tab](body, query); } catch (e) { body.innerHTML = String(emptyState({ iconName: 'info', title: 'Chargement impossible', text: e.message })); }
}

const RENDER = {};

// Messagerie : support (utilisateurs <-> equipe) et moderation des conversations acheteur-vendeur.
RENDER.messages = async (body, query) => {
  const kind = query.get('kind') === 'shop' ? 'shop' : 'support';
  const open = query.get('c');
  body.innerHTML = String(html`<div class="segmented mt-8" role="group" aria-label="Type de conversation">
      <button type="button" data-kind="support" aria-pressed="${kind === 'support'}">Support (écrits à l’équipe)</button>
      <button type="button" data-kind="shop" aria-pressed="${kind === 'shop'}">Acheteurs ↔ vendeurs</button>
    </div>
    <p class="small muted">${kind === 'support' ? 'Les messages que les acheteurs et vendeurs envoient à l’équipe. Tous les administrateurs les voient et peuvent répondre.' : 'Lecture seule, pour vérifier les échanges en cas de signalement. Pour intervenir, écrivez à l’utilisateur depuis sa fiche.'}</p>
    <div id="convList"><div class="skeleton"></div></div>`);
  body.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => go(`#/admin?tab=messages&kind=${b.dataset.kind}`)));
  const { conversations } = await get(`/api/admin/conversations?kind=${kind}`);
  const box = body.querySelector('#convList');
  box.innerHTML = conversations.length ? String(html`<div class="list">${conversations.map(c => html`<button class="list-row" type="button" data-conv="${c.id}">
      <span class="lead">${ic(c.kind === 'support' ? 'help' : 'chat')}</span>
      <span class="grow"><span class="title">${c.kind === 'support' ? html`${c.buyer.username} <span class="small muted">(${ROLE[c.buyer.role]})</span>` : html`${c.buyer.username} → ${c.seller.shopName || c.seller.username}`}${c.unread ? html` <span class="status open">${c.unread} nouveau(x)</span>` : ''}</span>
        <span class="sub sub-line">${(c.lastMessage || '').slice(0, 100)}</span><span class="sub sub-line">${fmtDate(c.lastMessageAt)} · ${c.total} message(s)</span></span>
      <span class="chev">${ic('chev')}</span></button>`)}</div>`)
    : String(emptyState({ iconName: 'chat', title: 'Aucune conversation', text: kind === 'support' ? 'Aucun utilisateur n’a encore écrit à l’équipe.' : 'Aucun échange entre acheteurs et vendeurs pour le moment.' }));
  box.querySelectorAll('[data-conv]').forEach(b => b.addEventListener('click', () => openConversation(Number(b.dataset.conv))));
  if (open) openConversation(Number(open));
};

async function openConversation(id) {
  let r;
  try { r = await get(`/api/admin/conversations/${id}`); } catch (e) { toastError(e); return; }
  const c = r.conversation;
  const title = c.kind === 'support' ? `Support – ${c.other.name}` : `${c.participants.buyer.username} → ${c.participants.seller.shopName || c.participants.seller.username}`;
  const m = openModal(html`<h2>${title}</h2>
    <div class="chat chat-modal">${r.messages.map(msg => bubble(msg, true))}</div>
    ${c.kind === 'support' ? html`<form class="chat-form" novalidate>
        <label class="sr-only" for="admReply">Réponse</label>
        <textarea id="admReply" class="input" maxlength="2000" rows="2" placeholder="Répondre au nom de l’équipe…" required></textarea>
        <button class="btn primary" type="submit">${ic('chat')} Envoyer</button>
      </form>` : html`<p class="small muted">Lecture seule.</p>`}
    <div class="modal-actions"><button type="button" class="btn" data-close>Fermer</button></div>`, { label: title });
  const chat = m.el.querySelector('.chat');
  chat.lastElementChild?.scrollIntoView({ block: 'end' });
  const form = m.el.querySelector('form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('textarea');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const { message } = await post(`/api/admin/conversations/${id}`, { body: text });
        chat.insertAdjacentHTML('beforeend', String(bubble({ mine: true, team: true, author: 'Vous (équipe)', body: message.body, createdAt: message.created_at }, true)));
        input.value = '';
        chat.lastElementChild.scrollIntoView({ block: 'end' });
      } catch (err) { toastError(err); }
    });
  });
}

/** Ecrire a un utilisateur au nom de l'equipe (certification, probleme signale...). */
function writeToUser(u) {
  const m = openModal(html`<h2>Écrire à ${u.username}</h2>
    <p class="muted small">Le message arrive dans sa messagerie, signé « Équipe Azriel Paradise ». Il pourra vous répondre au même endroit.</p>
    <form class="stack" novalidate>
      <div class="field"><label for="wuBody">Message</label><textarea id="wuBody" maxlength="2000" required></textarea></div>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button type="submit" class="btn primary">${ic('chat')} Envoyer</button></div>
    </form>`, { label: `Écrire à ${u.username}` });
  const form = m.el.querySelector('form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = form.querySelector('textarea').value.trim();
    if (!text) { form.querySelector('textarea').focus(); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const r = await post(`/api/admin/users/${u.id}/message`, { body: text });
        m.close();
        toast('Message envoyé');
        go(`#/admin?tab=messages&kind=support&c=${r.conversationId}`);
      } catch (err) { toastError(err); }
    });
  });
}

RENDER.overview = async (body) => {
  const s = await get('/api/admin/stats');
  const stat = (v, k, href) => html`<a class="stat plain-link" href="${href}"><div class="v">${v ?? 0}</div><div class="k">${k}</div></a>`;
  body.innerHTML = String(html`
    <h2 class="section-title">Comptes</h2>
    <div class="stats">${stat(s.users.total, 'Utilisateurs', '#/admin?tab=users')}${stat(s.users.buyers, 'Acheteurs', '#/admin?tab=users&role=buyer')}${stat(s.users.sellers, 'Vendeurs', '#/admin?tab=users&role=seller')}
      ${stat(s.users.pending_sellers, 'Demandes vendeur', '#/admin?tab=users&sellerStatus=pending')}${stat(s.users.suspended, 'Suspendus', '#/admin?tab=users&status=suspended')}${stat(s.users.banned, 'Bannis', '#/admin?tab=users&status=banned')}
      ${stat(s.users.new_7d, 'Inscrits (7 jours)', '#/admin?tab=users')}${stat(s.users.open_reports, 'Signalements ouverts', '#/admin?tab=reports')}</div>
    <h2 class="section-title">Ventes</h2>
    <div class="stats">${stat(fcfa(s.orders.revenue), 'Chiffre d’affaires payé', '#/admin?tab=orders')}${stat(fcfa(s.orders.revenue_30d), 'Payé (30 jours)', '#/admin?tab=orders')}
      ${stat(s.orders.pending_payment, 'En attente de paiement', '#/admin?tab=orders&status=pending_payment')}${stat(s.orders.paid, 'À préparer', '#/admin?tab=orders&status=paid')}
      ${stat(s.orders.shipped, 'Expédiées', '#/admin?tab=orders&status=shipped')}${stat(s.orders.delivered, 'Livrées', '#/admin?tab=orders&status=delivered')}</div>
    <h2 class="section-title">Catalogue</h2>
    <div class="stats">${stat(s.products.active, 'Publiés', '#/admin?tab=products&status=active')}${stat(s.products.out_of_stock, 'En rupture', '#/admin?tab=products')}${stat(s.products.hidden, 'Masqués', '#/admin?tab=products&status=hidden')}${stat(s.products.blocked, 'Bloqués', '#/admin?tab=products&status=blocked')}</div>
    <div class="split mt-16">
      <div><h2 class="section-title">Dernières commandes</h2>${ordersTable(s.recentOrders)}</div>
      <div><h2 class="section-title">Recherches fréquentes</h2><div class="list">${s.topSearches.length ? s.topSearches.map(t => html`<div class="list-row"><span class="grow">${t.query}</span><span class="status">${t.occurrences}</span></div>`) : html`<div class="list-row muted">Aucune recherche enregistrée</div>`}</div></div>
    </div>`);
  bindOrderRows(body);
};

// ------------------------------------------------------------ Utilisateurs
RENDER.users = async (body, query) => {
  const f = { q: query.get('q') || '', role: query.get('role') || '', status: query.get('status') || '', sellerStatus: query.get('sellerStatus') || '' };
  const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const r = await get('/api/admin/users' + (qs ? '?' + qs : ''));
  body.innerHTML = String(html`
    <form class="toolbar" id="uFilter" role="search">
      <label class="sr-only" for="uq">Rechercher</label><input class="input" id="uq" name="q" type="search" placeholder="Nom, identifiant, e-mail, téléphone" value="${f.q}">
      <select class="input" name="role" aria-label="Rôle"><option value="">Tous les rôles</option>${Object.entries(ROLE).map(([k, l]) => html`<option value="${k}" ${f.role === k ? raw('selected') : ''}>${l}</option>`)}</select>
      <select class="input" name="status" aria-label="Statut"><option value="">Tous les statuts</option>${Object.entries(USTATUS).map(([k, l]) => html`<option value="${k}" ${f.status === k ? raw('selected') : ''}>${l}</option>`)}</select>
      <select class="input" name="sellerStatus" aria-label="Statut vendeur"><option value="">Statut vendeur</option>${Object.entries(SELLER).filter(([k]) => k !== 'none').map(([k, l]) => html`<option value="${k}" ${f.sellerStatus === k ? raw('selected') : ''}>${l}</option>`)}</select>
      <button class="btn primary" type="submit">${ic('search')} Filtrer</button>
    </form>
    <p class="small muted">${r.total} utilisateur(s)</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Utilisateur</th><th>Rôle</th><th>Statut</th><th>Vendeur</th><th>Commandes</th><th>Inscription</th></tr></thead><tbody>
      ${r.users.map(u => html`<tr class="clickable" data-user="${u.id}" tabindex="0"><td><strong>${u.username}</strong><div class="small muted">${u.email || ''}${u.name ? ' · ' + u.name : ''}</div></td>
        <td>${ROLE[u.role]}</td><td><span class="status ${u.status}">${USTATUS[u.status]}</span></td><td>${u.sellerStatus !== 'none' ? html`<span class="status ${u.sellerStatus}">${SELLER[u.sellerStatus]}</span>` : '—'}</td>
        <td>${u.orderCount}</td><td class="small">${fmtDate(u.createdAt, { time: false })}</td></tr>`)}
    </tbody></table></div>`);
  body.querySelector('#uFilter').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(e.currentTarget);
    const p = new URLSearchParams({ tab: 'users', ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) });
    go('#/admin?' + p.toString());
  });
  body.querySelectorAll('[data-user]').forEach(tr => {
    const open = () => userModal(tr.dataset.user, () => RENDER.users(body, query));
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
  });
};

async function userModal(id, refresh) {
  let d;
  try { d = await get(`/api/admin/users/${id}`); } catch (e) { toastError(e); return; }
  const u = d.user;
  const self = u.id === state.user.id;
  const protectedAcc = u.role === 'admin';
  const m = openModal(html`
    <div class="row"><h2 class="grow-1">${u.username}</h2><button class="remove-x" type="button" data-close aria-label="Fermer">${ic('x')}</button></div>
    <p class="small muted">${u.name || ''} · ${u.email || 'sans e-mail'} · ${u.phone || 'sans téléphone'}</p>
    <div class="row"><span class="status">${ROLE[u.role]}</span><span class="status ${u.status}">${USTATUS[u.status]}</span>${u.sellerStatus !== 'none' ? html`<span class="status ${u.sellerStatus}">Vendeur : ${SELLER[u.sellerStatus]}</span>` : ''}${u.shopVerified ? html`<span class="badge verified">Certifié</span>` : ''}</div>
    ${u.statusReason ? html`<p class="small">Motif : ${u.statusReason}${u.suspendedUntil ? ' · jusqu’au ' + fmtDate(u.suspendedUntil) : ''}</p>` : ''}
    ${u.shopName ? html`<p class="small">Boutique : <strong>${u.shopName}</strong>${u.shopDescription ? ' – ' + u.shopDescription : ''}</p>` : ''}
    <div class="stats my-12">
      <div class="stat"><div class="v">${d.activity.orders}</div><div class="k">Commandes</div></div>
      <div class="stat"><div class="v">${fcfa(d.activity.spent)}</div><div class="k">Dépensé</div></div>
      <div class="stat"><div class="v">${d.activity.products}</div><div class="k">Produits</div></div>
      <div class="stat"><div class="v">${d.activity.active_sessions}</div><div class="k">Sessions</div></div>
    </div>
    <p class="small muted">Inscrit le ${fmtDate(u.createdAt)} · dernière connexion ${u.lastLoginAt ? fmtDate(u.lastLoginAt) : 'jamais'}</p>
    ${protectedAcc || self ? html`<p class="panel small">Les comptes administrateurs ne sont pas modifiables depuis l’interface (script <code>create-admin</code>).</p>` : html`
      <h3 class="section-title">Actions</h3>
      <div class="row">
        ${u.sellerStatus === 'pending' ? html`<button class="btn sm success" data-act="seller-approve">Approuver le vendeur</button><button class="btn sm" data-act="seller-reject">Refuser</button>` : ''}
        ${['rejected', 'revoked'].includes(u.sellerStatus) ? html`<button class="btn sm" data-act="seller-approve">Rétablir vendeur</button>` : ''}
        ${u.role === 'seller' ? html`<button class="btn sm ${u.shopVerified ? '' : 'success'}" data-act="${u.shopVerified ? 'unverify' : 'verify'}">${u.shopVerified ? 'Retirer la certification' : 'Certifier le vendeur'}</button><button class="btn sm danger" data-act="seller-revoke">Retirer les droits vendeur</button>` : ''}
        <button class="btn sm" data-act="message">${ic('chat')} Écrire</button>
        ${u.status !== 'active' ? html`<button class="btn sm success" data-act="activate">Réactiver</button>` : ''}
        ${u.status === 'active' ? html`<button class="btn sm" data-act="suspend">Suspendre</button>` : ''}
        ${u.status !== 'banned' ? html`<button class="btn sm danger" data-act="ban">Bannir</button>` : ''}
        <button class="btn sm" data-act="reset">Lien de réinitialisation</button>
        <button class="btn sm danger" data-act="delete">${ic('trash')} Supprimer</button>
      </div>`}
    ${d.orders.length ? html`<h3 class="section-title">Commandes récentes</h3><div class="list">${d.orders.map(o => html`<div class="list-row"><span class="grow">${o.reference}<span class="sub sub-line">${fmtDate(o.created_at)} · ${fcfa(o.total)}</span></span><span class="status ${o.status}">${OSTATUS[o.status]}</span></div>`)}</div>` : ''}
    ${d.logs.length ? html`<h3 class="section-title">Historique administratif</h3><div class="list">${d.logs.map(l => html`<div class="list-row small"><span class="grow">${l.action}${l.details && l.details.reason ? ' – ' + l.details.reason : ''}</span><span class="muted">${l.admin_username || ''} · ${fmtDate(l.created_at)}</span></div>`)}</div>` : ''}
  `, { label: `Utilisateur ${u.username}` });

  m.el.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', async () => {
    const act = b.dataset.act;
    try {
      if (act === 'message') { m.close(); writeToUser(u); return; }
      if (act === 'seller-approve') await patch(`/api/admin/users/${id}/seller`, { action: 'approve' });
      else if (act === 'verify' || act === 'unverify') await patch(`/api/admin/users/${id}/verified`, { verified: act === 'verify' });
      else if (act === 'seller-reject' || act === 'seller-revoke') {
        const c = await confirmDialog({ title: act === 'seller-reject' ? 'Refuser la demande vendeur ?' : 'Retirer les droits vendeur ?', message: act === 'seller-revoke' ? 'Ses produits seront masqués du catalogue.' : 'L’utilisateur sera notifié.', withReason: true, confirmLabel: 'Confirmer', danger: true });
        if (!c) return;
        await patch(`/api/admin/users/${id}/seller`, { action: act === 'seller-reject' ? 'reject' : 'revoke', reason: c.reason });
      } else if (act === 'activate') await patch(`/api/admin/users/${id}/status`, { status: 'active' });
      else if (act === 'suspend' || act === 'ban') {
        const c = await confirmDialog({ title: act === 'ban' ? `Bannir ${u.username} ?` : `Suspendre ${u.username} ?`, message: act === 'ban' ? 'Le compte sera déconnecté et ne pourra plus se connecter. Ses produits seront masqués.' : 'Le compte sera déconnecté immédiatement. La suspension dure 7 jours (modifiable en réactivant).', withReason: true, confirmLabel: act === 'ban' ? 'Bannir' : 'Suspendre', danger: true });
        if (!c) return;
        await patch(`/api/admin/users/${id}/status`, act === 'ban' ? { status: 'banned', reason: c.reason } : { status: 'suspended', reason: c.reason, days: 7 });
      } else if (act === 'reset') {
        const r = await post(`/api/admin/users/${id}/reset-link`);
        m.close();
        const mm = openModal(html`<h2>Lien de réinitialisation</h2><p class="muted">Valable ${r.expiresInHours} h, utilisable une seule fois (lien Supabase). Transmettez-le uniquement à ${u.username} (WhatsApp, e-mail). Il ne sera plus affiché.</p>
          <div class="field"><label for="rl">Lien</label><input id="rl" readonly value="${r.resetUrl}"></div>
          <div class="modal-actions"><button class="btn" data-close>Fermer</button><button class="btn primary" type="button" id="copyRl">Copier</button></div>`, { label: 'Lien de réinitialisation' });
        mm.el.querySelector('#copyRl').addEventListener('click', async () => { try { await navigator.clipboard.writeText(r.resetUrl); toast('Lien copié'); } catch { mm.el.querySelector('#rl').select(); } });
        return;
      } else if (act === 'delete') {
        const c = await confirmDialog({ title: `Supprimer le compte ${u.username} ?`, message: 'Les données personnelles seront effacées définitivement. Les commandes sont conservées de façon anonyme.', typeToConfirm: u.username, confirmLabel: 'Supprimer définitivement', danger: true });
        if (!c) return;
        await del(`/api/admin/users/${id}`, { confirm: c.typed });
      }
      toast('Action enregistrée');
      m.close();
      refresh();
    } catch (e) { toastError(e); }
  }));
}

// ---------------------------------------------------------------- Produits
RENDER.products = async (body, query) => {
  const status = query.get('status') || '';
  const q = query.get('q') || '';
  const r = await get(`/api/admin/products?limit=200${status ? '&status=' + status : ''}${q ? '&q=' + encodeURIComponent(q) : ''}`);
  body.innerHTML = String(html`
    <form class="toolbar" id="pFilter" role="search"><label class="sr-only" for="pq">Rechercher</label><input class="input" id="pq" name="q" type="search" placeholder="Titre ou marque" value="${q}">
      <select class="input" name="status" aria-label="Statut"><option value="">Tous</option>${Object.entries(PSTATUS).map(([k, l]) => html`<option value="${k}" ${status === k ? raw('selected') : ''}>${l}</option>`)}</select>
      <button class="btn" type="submit">Filtrer</button><button class="btn primary" type="button" id="newP">${ic('plus')} Produit plateforme</button></form>
    <p class="small muted">${r.total} produit(s)</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Produit</th><th>Vendeur</th><th>Prix</th><th>Stock</th><th>Statut</th><th>Actions</th></tr></thead><tbody>
    ${r.products.map(p => html`<tr><td><div class="row nowrap">${safeImg(p.image_url) ? html`<img src="${safeImg(p.image_url)}" alt="" width="40" height="40" class="mini-thumb" loading="lazy" decoding="async">` : ''}<strong>${p.title}</strong></div></td>
      <td class="small">${p.seller ? p.seller.shopName : 'Azriel Paradise'}</td><td>${fcfa(p.price)}</td><td>${p.stock}</td><td><span class="status ${p.status}">${PSTATUS[p.status]}</span></td>
      <td><div class="row nowrap">
        <button class="btn sm" data-edit="${p.id}" aria-label="Modifier ${p.title}">${ic('edit')}</button>
        ${p.status !== 'active' && p.status !== 'removed' ? html`<button class="btn sm" data-st="active" data-id="${p.id}">Publier</button>` : ''}
        ${p.status === 'active' ? html`<button class="btn sm" data-st="hidden" data-id="${p.id}">Masquer</button>` : ''}
        ${p.status !== 'blocked' && p.status !== 'removed' ? html`<button class="btn sm danger" data-st="blocked" data-id="${p.id}">Bloquer</button>` : ''}
        <button class="btn sm danger" data-delp="${p.id}" aria-label="Supprimer ${p.title}">${ic('trash')}</button></div></td></tr>`)}
    </tbody></table></div>`);
  const refresh = () => RENDER.products(body, query);
  body.querySelector('#pFilter').addEventListener('submit', (e) => { e.preventDefault(); const d = formData(e.currentTarget); go('#/admin?' + new URLSearchParams({ tab: 'products', ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) })); });
  const byId = new Map(r.products.map(p => [String(p.id), p]));
  body.querySelector('#newP').addEventListener('click', () => productModal(null, refresh));
  body.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => productModal(byId.get(b.dataset.edit), refresh)));
  body.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', async () => {
    let reason;
    if (b.dataset.st === 'blocked') { const c = await confirmDialog({ title: 'Bloquer ce produit ?', message: 'Il sera retiré du catalogue et le vendeur ne pourra pas le republier.', withReason: true, confirmLabel: 'Bloquer', danger: true }); if (!c) return; reason = c.reason; }
    busy(b, async () => { try { await patch(`/api/admin/products/${b.dataset.id}/status`, { status: b.dataset.st, reason }); toast('Statut modifié'); refresh(); } catch (e) { toastError(e); } });
  }));
  body.querySelectorAll('[data-delp]').forEach(b => b.addEventListener('click', async () => {
    const c = await confirmDialog({ title: 'Supprimer ce produit ?', message: 'Suppression définitive s’il n’a jamais été commandé ; sinon il est retiré du catalogue et conservé dans l’historique des commandes.', confirmLabel: 'Supprimer', danger: true });
    if (c) busy(b, async () => { try { const r2 = await del(`/api/admin/products/${b.dataset.delp}`, { confirm: true }); toast(r2.message); refresh(); } catch (e) { toastError(e); } });
  }));
};

async function productModal(p, refresh) {
  const cats = await loadCategories();
  const isNew = !p;
  p = p || { subcategory: 'ordinary', stock: 0 };
  const m = openModal(html`<h2>${isNew ? 'Nouveau produit (plateforme)' : 'Modifier le produit'}</h2><form novalidate>
    <div class="field"><label for="apTitle">Titre</label><input id="apTitle" name="title" required value="${p.title || ''}"></div>
    <div class="form-grid two">
      <div class="field"><label for="apCat">Catégorie</label><select id="apCat" name="category">${cats.map(c => html`<option value="${c.slug}" ${p.category === c.slug ? raw('selected') : ''}>${c.name}</option>`)}</select></div>
      <div class="field"><label for="apSub">Type</label><select id="apSub" name="subcategory">${[['ordinary', 'Ordinaire'], ['phone', 'Téléphone'], ['computer', 'Ordinateur'], ['restricted', 'Sensible']].map(([v, l]) => html`<option value="${v}" ${p.subcategory === v ? raw('selected') : ''}>${l}</option>`)}</select></div>
      <div class="field"><label for="apPrice">Prix (FCFA)</label><input id="apPrice" name="price" type="number" min="100" required value="${p.price || ''}"></div>
      <div class="field"><label for="apStock">Stock</label><input id="apStock" name="stock" type="number" min="0" required value="${p.stock ?? 0}"></div>
      <div class="field"><label for="apOld">Ancien prix</label><input id="apOld" name="old_price" type="number" min="100" value="${p.old_price || ''}"></div>
      <div class="field"><label for="apBrand">Marque</label><input id="apBrand" name="brand" value="${p.brand || ''}"></div>
    </div>
    <div class="field"><label for="apImg">URL de l’image</label><input id="apImg" name="image_url" type="url" value="${p.seller_id ? '' : (p.image_url || '')}" ${p.seller_id ? raw('disabled placeholder="Photos gérées par le vendeur"') : ''}></div>
    <div class="field"><label for="apDesc">Description</label><textarea id="apDesc" name="description">${p.description || ''}</textarea></div>
    <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: 'Produit' });
  const f = m.el.querySelector('form');
  f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
    clearErrors(f);
    const d = formData(f);
    const b = { title: d.title, category: d.category, subcategory: d.subcategory, price: Number(d.price), stock: Number(d.stock), brand: d.brand || undefined, description: d.description || undefined, old_price: d.old_price ? Number(d.old_price) : undefined };
    if (d.image_url) b.image_url = d.image_url;
    try { if (isNew) await post('/api/admin/products', b); else await patch(`/api/admin/products/${p.id}`, b); m.close(); toast('Produit enregistré'); refresh(); } catch (err) { showErrors(f, err); }
  }); });
}

// --------------------------------------------------------------- Commandes
function ordersTable(orders) {
  if (!orders.length) return html`<div class="list"><div class="list-row muted">Aucune commande</div></div>`;
  return html`<div class="table-wrap"><table class="data"><thead><tr><th>Référence</th><th>Client</th><th>Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>
    ${orders.map(o => html`<tr class="clickable" data-order="${o.id}" tabindex="0"><td><strong>${o.reference}</strong></td><td class="small">${o.customer_name}${o.username ? html`<div class="muted">@${o.username}</div>` : ''}</td>
      <td>${fcfa(o.total)}</td><td><span class="status ${o.status}">${OSTATUS[o.status]}</span></td><td class="small">${fmtDate(o.created_at)}</td></tr>`)}</tbody></table></div>`;
}

let ordersRefresh = () => {};
function bindOrderRows(root) {
  root.querySelectorAll('[data-order]').forEach(tr => {
    const open = () => orderModal(Number(tr.dataset.order));
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
  });
}

RENDER.orders = async (body, query) => {
  const status = query.get('status') || '';
  const q = query.get('q') || '';
  const r = await get(`/api/admin/orders?limit=200${status ? '&status=' + status : ''}${q ? '&q=' + encodeURIComponent(q) : ''}`);
  body.innerHTML = String(html`<form class="toolbar" id="oFilter" role="search"><label class="sr-only" for="oq">Rechercher</label><input class="input" id="oq" name="q" type="search" placeholder="Référence, client, téléphone" value="${q}">
    <select class="input" name="status" aria-label="Statut"><option value="">Tous les statuts</option>${Object.entries(OSTATUS).map(([k, l]) => html`<option value="${k}" ${status === k ? raw('selected') : ''}>${l}</option>`)}</select>
    <button class="btn" type="submit">Filtrer</button></form><p class="small muted">${r.total} commande(s)</p>${ordersTable(r.orders)}`);
  body.querySelector('#oFilter').addEventListener('submit', (e) => { e.preventDefault(); const d = formData(e.currentTarget); go('#/admin?' + new URLSearchParams({ tab: 'orders', ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) })); });
  ordersRefresh = () => RENDER.orders(body, query);
  bindOrderRows(body);
};

async function orderModal(id) {
  let o;
  try { o = (await get(`/api/admin/orders/${id}`)).order; } catch (e) { toastError(e); return; }
  const next = NEXT[o.status] || [];
  const m = openModal(html`
    <div class="row"><h2 class="grow-1">${o.reference}</h2><button class="remove-x" type="button" data-close aria-label="Fermer">${ic('x')}</button></div>
    <div class="row"><span class="status ${o.status}">${OSTATUS[o.status]}</span><span class="status ${o.payment_status}">Paiement : ${o.payment_status}</span></div>
    <p class="small">${o.customer_name} · ${o.customer_phone}${o.delivery_address ? ' · ' + o.delivery_address : ''}${o.customer ? html`<br>Compte : @${o.customer.username}` : ''}</p>
    ${o.items.map(i => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
    <div class="summary-row small"><span>Livraison (${o.delivery_mode})</span><span>${fcfa(o.shipping_fee)}</span></div>
    <div class="summary-row total"><span>Total</span><span>${fcfa(o.total)}</span></div>
    ${o.notes ? html`<p class="small">Remarque : ${o.notes}</p>` : ''}
    ${o.payments.length ? html`<h3 class="section-title">Paiements</h3>${o.payments.map(p => html`<div class="summary-row small"><span>${p.provider}${p.provider_ref ? ' · ' + p.provider_ref : ''}</span><span class="status ${p.status}">${p.status}</span></div>`)}` : ''}
    <h3 class="section-title">Historique</h3><ol class="timeline">${o.history.map(h => html`<li><strong>${OSTATUS[h.to_status]}</strong><div class="small muted">${fmtDate(h.created_at)} · ${h.source}${h.changed_by_username ? ' (@' + h.changed_by_username + ')' : ''}${h.note ? ' · ' + h.note : ''}</div></li>`)}</ol>
    ${o.status === 'pending_payment' ? html`<form class="panel" id="payForm"><p class="small"><strong>Paiement Wave manuel :</strong> vérifiez d’abord dans votre compte Wave Business que ${fcfa(o.total)} ont bien été reçus.</p>
      <div class="field"><label for="wref">Référence de la transaction Wave (recommandé)</label><input id="wref" name="reference" maxlength="100"></div>
      <button class="btn success block" type="submit">Confirmer le paiement reçu</button></form>` : ''}
    ${next.length ? html`<div class="modal-actions">${next.map(s => html`<button class="btn ${s === 'cancelled' ? 'danger' : 'primary'}" type="button" data-to="${s}">${s === 'cancelled' ? 'Annuler la commande' : 'Passer à « ' + OSTATUS[s] + ' »'}</button>`)}</div>` : ''}
  `, { label: `Commande ${o.reference}` });
  const pf = m.el.querySelector('#payForm');
  if (pf) pf.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = await confirmDialog({ title: 'Confirmer le paiement ?', message: `Vous attestez avoir reçu ${fcfa(o.total)} sur Wave pour ${o.reference}. Action journalisée.`, confirmLabel: 'Confirmer' });
    if (!c) return;
    try { await post(`/api/admin/orders/${id}/confirm-payment`, formData(pf)); toast('Paiement confirmé'); m.close(); ordersRefresh(); } catch (err) { toastError(err); }
  });
  m.el.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', async () => {
    const to = b.dataset.to;
    let note;
    if (to === 'cancelled') { const c = await confirmDialog({ title: 'Annuler la commande ?', message: 'Les articles seront remis en stock. Le client sera notifié.', withReason: true, reasonLabel: 'Motif (communiqué au client)', confirmLabel: 'Annuler la commande', danger: true }); if (!c) return; note = c.reason; }
    busy(b, async () => { try { await patch(`/api/admin/orders/${id}/status`, { status: to, note }); toast('Statut mis à jour'); m.close(); ordersRefresh(); } catch (e) { toastError(e); } });
  }));
}

// ------------------------------------------------------------- Categories
RENDER.categories = async (body) => {
  const { categories } = await get('/api/admin/categories');
  body.innerHTML = String(html`<form class="toolbar" id="catForm" novalidate>
      <div class="field toolbar-field"><label class="sr-only" for="cName">Nom</label><input class="input" id="cName" name="name" placeholder="Nom (ex. Accessoires)" required></div>
      <div class="field toolbar-field"><label class="sr-only" for="cSlug">Identifiant</label><input class="input" id="cSlug" name="slug" placeholder="identifiant (ex. accessoires)" required pattern="[a-z0-9-]+"></div>
      <button class="btn primary" type="submit">${ic('plus')} Ajouter</button></form>
    <div class="list">${categories.map(c => html`<div class="list-row"><span class="grow"><span class="title">${c.name}</span><span class="sub sub-line">${c.slug} · ${c.product_count} produit(s) publiés</span></span>
      <span class="status ${c.active ? 'active' : 'cancelled'}">${c.active ? 'Active' : 'Désactivée'}</span>
      <button class="btn sm" type="button" data-cat="${c.id}" data-active="${c.active}">${c.active ? 'Désactiver' : 'Activer'}</button></div>`)}</div>`);
  const f = body.querySelector('#catForm');
  f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
    clearErrors(f);
    try { await post('/api/admin/categories', formData(f)); state.categories = []; toast('Catégorie ajoutée'); RENDER.categories(body); } catch (err) { showErrors(f, err); }
  }); });
  body.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => busy(b, async () => {
    try { await patch(`/api/admin/categories/${b.dataset.cat}`, { active: b.dataset.active !== '1' }); state.categories = []; toast('Catégorie mise à jour'); RENDER.categories(body); } catch (e) { toastError(e); }
  })));
};

// ----------------------------------------------------------- Signalements
RENDER.reports = async (body) => {
  const { reports } = await get('/api/admin/reports');
  const CAT = { bug: 'Technique', order: 'Commande', payment: 'Paiement', account: 'Compte', seller: 'Vendeur', other: 'Autre' };
  body.innerHTML = reports.length ? String(html`<div class="stack">${reports.map(r => html`<div class="card">
      <div class="row"><span class="status ${r.status}">${r.status === 'open' ? 'Ouvert' : 'Traité'}</span><strong>${CAT[r.category]}</strong><span class="spacer"></span><span class="small muted">@${r.username || 'supprimé'} · ${fmtDate(r.created_at)}</span></div>
      <p>${r.message}</p>${r.page ? html`<p class="small muted">Page : ${r.page}</p>` : ''}${r.admin_note ? html`<p class="small">Réponse : ${r.admin_note}</p>` : ''}
      ${r.status === 'open' ? html`<button class="btn sm success" type="button" data-resolve="${r.id}">Marquer comme traité</button>` : ''}</div>`)}</div>`)
    : String(emptyState({ iconName: 'flag', title: 'Aucun signalement', text: 'Les problèmes signalés par les utilisateurs apparaîtront ici.' }));
  body.querySelectorAll('[data-resolve]').forEach(b => b.addEventListener('click', async () => {
    const c = await confirmDialog({ title: 'Clore ce signalement ?', message: 'L’utilisateur recevra une notification avec votre réponse.', withReason: true, reasonLabel: 'Réponse', confirmLabel: 'Clore' });
    if (c) { try { await patch(`/api/admin/reports/${b.dataset.resolve}`, { status: 'resolved', note: c.reason }); toast('Signalement traité'); RENDER.reports(body); } catch (e) { toastError(e); } }
  }));
};

RENDER.payments = async (body) => {
  const { payments } = await get('/api/admin/payments');
  body.innerHTML = payments.length ? String(html`<div class="table-wrap"><table class="data"><thead><tr><th>Commande</th><th>Moyen</th><th>Référence</th><th>Montant</th><th>Statut</th><th>Confirmé par</th><th>Date</th></tr></thead><tbody>
    ${payments.map(p => html`<tr><td>${p.reference}</td><td>${p.provider === 'wave_manual' ? 'Wave (manuel)' : 'Wave (API)'}</td><td class="small">${p.provider_ref || '—'}</td><td>${fcfa(p.amount)}</td><td><span class="status ${p.status}">${p.status}</span></td><td class="small">${p.confirmed_by_username ? '@' + p.confirmed_by_username : (p.provider === 'wave' ? 'Webhook Wave' : '—')}</td><td class="small">${fmtDate(p.updated_at)}</td></tr>`)}
    </tbody></table></div>`) : String(emptyState({ iconName: 'card', title: 'Aucun paiement', text: 'Les paiements confirmés (webhook Wave ou confirmation manuelle) apparaîtront ici.' }));
};

RENDER.logs = async (body) => {
  const { logs } = await get('/api/admin/logs?limit=200');
  body.innerHTML = logs.length ? String(html`<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Administrateur</th><th>Action</th><th>Cible</th><th>Détails</th></tr></thead><tbody>
    ${logs.map(l => html`<tr><td class="small">${fmtDate(l.created_at)}</td><td>@${l.admin_username || '—'}</td><td>${l.action}</td><td class="small">${l.target_type || ''} ${l.target_id || ''}</td><td class="small">${l.details ? Object.entries(l.details).filter(([, v]) => v !== null).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ') : ''}</td></tr>`)}
    </tbody></table></div>`) : String(emptyState({ iconName: 'file', title: 'Journal vide', text: 'Chaque action administrative sera tracée ici.' }));
};
