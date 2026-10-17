// Connexion (e-mail OU nom d'utilisateur), inscription, mot de passe oublie,
// reinitialisation, et espace Profil.
import { post, get } from '../api.js';
import { state, afterLogin, clearSession, loadInfo } from '../store.js';
import { initPrefs } from '../prefs.js';
import { html, ic, pageHead, passwordField, formData, showErrors, clearErrors, busy, toast, toastError, setTitle, avatarHtml, emptyState } from '../ui.js';
import { go } from '../router.js';

function nextTarget(query) {
  const n = query.get('next');
  return n && n.startsWith('#/') && !n.startsWith('#/login') ? n : '#/account';
}

export function login(view, params, query) {
  setTitle('Connexion');
  if (state.user) { go(nextTarget(query)); return; }
  view.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead('Connexion', '#/')}
    <form class="card" id="loginForm" novalidate>
      <div class="field"><label for="identifier">Adresse e-mail ou nom d’utilisateur</label>
        <input id="identifier" name="identifier" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
      ${passwordField({ name: 'password', label: 'Mot de passe' })}
      <button class="btn primary block" type="submit">Se connecter</button>
      <div class="row between mt-10">
        <a class="link-btn" href="#/forgot">Mot de passe oublié ?</a>
        <a class="link-btn" href="#/register${query.get('next') ? '?next=' + encodeURIComponent(query.get('next')) : ''}">Créer un compte</a>
      </div>
    </form></div>`);
  const form = view.querySelector('#loginForm');
  form.identifier.focus();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(form.querySelector('[type=submit]'), async () => {
      clearErrors(form);
      try {
        const me = await post('/api/auth/login', formData(form));
        await afterLogin(me);
        initPrefs();
        toast(`Bienvenue ${me.user.firstName || me.user.username}`);
        go(me.user.role === 'admin' && !query.get('next') ? '#/admin' : nextTarget(query));
      } catch (err) { showErrors(form, err); }
    });
  });
}

export function register(view, params, query) {
  setTitle('Créer un compte');
  if (state.user) { go('#/account'); return; }
  view.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead('Créer un compte', '#/login')}
    <form class="card" id="regForm" novalidate>
      <fieldset class="field account-type"><legend>Je m’inscris en tant que</legend>
        <label class="type-card"><input type="radio" name="accountType" value="buyer" checked><span>${ic('bag')}<strong>Acheteur</strong><span class="small muted">J’achète des produits</span></span></label>
        <label class="type-card"><input type="radio" name="accountType" value="seller"><span>${ic('store')}<strong>Vendeur</strong><span class="small muted">Je vends mes produits</span></span></label>
      </fieldset>
      <div id="shopFields" hidden>
        <div class="field"><label for="shopName">Nom de votre boutique</label><input id="shopName" name="shopName" maxlength="80"></div>
        <div class="field"><label for="shopDescription">Ce que vous vendez (facultatif)</label><textarea id="shopDescription" name="shopDescription" maxlength="1000"></textarea></div>
      </div>
      <div class="field"><label for="username">Nom d’utilisateur</label><input id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="30">
        <span class="hint">3 à 30 caractères : lettres, chiffres, point, tiret.</span></div>
      <div class="field"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="phone">Téléphone (facultatif)</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+225 01 02 03 04 05"></div>
      ${passwordField({ name: 'password', label: 'Mot de passe (8 caractères minimum)', autocomplete: 'new-password', minlength: 8 })}
      <button class="btn primary block" type="submit">Créer mon compte</button>
      <p class="small muted center" id="typeHint">Vous pourrez aussi devenir vendeur plus tard depuis votre profil.</p>
    </form></div>`);
  const form = view.querySelector('#regForm');
  form.username.focus();
  const shopBox = form.querySelector('#shopFields');
  form.querySelectorAll('[name=accountType]').forEach(r => r.addEventListener('change', () => {
    const seller = form.querySelector('[name=accountType]:checked').value === 'seller';
    shopBox.hidden = !seller;
    form.querySelector('#typeHint').textContent = seller ? 'Votre boutique sera ouverte dès qu’un administrateur aura validé votre demande. Vous pourrez acheter en attendant.' : 'Vous pourrez aussi devenir vendeur plus tard depuis votre profil.';
  }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(form.querySelector('[type=submit]'), async () => {
      clearErrors(form);
      const data = formData(form);
      if (!data.phone) delete data.phone;
      if (data.accountType !== 'seller') { delete data.shopName; delete data.shopDescription; }
      else if (!data.shopDescription) delete data.shopDescription;
      try {
        const me = await post('/api/auth/register', data);
        if (me.needsConfirmation) {
          // Supabase envoie un e-mail : le compte s'active au clic sur le lien.
          view.innerHTML = String(html`<div class="auth-wrap">${pageHead('Vérifiez vos e-mails', '#/login')}
            <div class="card stack"><p>${me.message}</p>
            <p class="muted small">Adresse : ${data.email}. Pensez à regarder dans les indésirables. Après le clic sur le lien, vous serez connecté automatiquement.</p>
            <a class="btn primary" href="#/login">Aller à la connexion</a></div></div>`);
          return;
        }
        await afterLogin(me);
        initPrefs();
        toast('Compte créé. Bienvenue sur Azriel Paradise !');
        go(nextTarget(query));
      } catch (err) { showErrors(form, err); }
    });
  });
}

export function forgot(view) {
  setTitle('Mot de passe oublié');
  view.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead('Mot de passe oublié', '#/login')}
    <form class="card" id="fForm" novalidate>
      <p class="muted">Indiquez votre e-mail ou votre nom d’utilisateur.</p>
      <div class="field"><label for="fid">Adresse e-mail ou nom d’utilisateur</label><input id="fid" name="identifier" autocomplete="username" required></div>
      <button class="btn primary block" type="submit">Continuer</button>
      <div id="fMsg" aria-live="polite"></div>
    </form></div>`);
  const form = view.querySelector('#fForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(form.querySelector('[type=submit]'), async () => {
      clearErrors(form);
      try {
        const r = await post('/api/auth/forgot', formData(form));
        const info = await loadInfo();
        const wa = info.supportWhatsapp;
        view.querySelector('#fMsg').innerHTML = String(html`<div class="panel mt-12">${r.message}
          ${!r.emailDelivery && wa ? html`<a class="btn whatsapp block mt-10" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, '')}?text=${encodeURIComponent('Bonjour, je souhaite réinitialiser le mot de passe de mon compte Azriel Paradise.')}">${ic('chat')} Contacter le support</a>` : ''}</div>`);
      } catch (err) { showErrors(form, err); }
    });
  });
}

export function reset(view, { token }) {
  setTitle('Nouveau mot de passe');
  view.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead('Choisir un nouveau mot de passe', '#/login')}
    <form class="card" id="rForm" novalidate>
      ${passwordField({ name: 'password', label: 'Nouveau mot de passe (8 caractères minimum)', autocomplete: 'new-password', minlength: 8 })}
      ${passwordField({ name: 'confirm', id: 'confirmPw', label: 'Confirmer le mot de passe', autocomplete: 'new-password' })}
      <button class="btn primary block" type="submit">Enregistrer</button>
    </form></div>`);
  const form = view.querySelector('#rForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = formData(form);
    if (d.password !== d.confirm) { showErrors(form, { message: 'Les deux mots de passe ne correspondent pas.', fields: { confirm: 'Différent du premier.' } }); return; }
    busy(form.querySelector('[type=submit]'), async () => {
      try {
        const r = await post('/api/auth/reset', { token, password: d.password });
        toast(r.message);
        go('#/login');
      } catch (err) { showErrors(form, err); }
    });
  });
}

export async function logout() {
  try { await post('/api/auth/logout'); } catch (e) { toastError(e); return; }
  clearSession();
  initPrefs();
  toast('Vous êtes déconnecté');
  go('#/');
}

// -------------------------------------------------------------- Profil
export async function account(view) {
  setTitle('Mon profil');
  const u = state.user;
  if (!u) {
    view.innerHTML = String(html`${pageHead('Mon profil', null)}
      ${emptyState({ iconName: 'user', title: 'Bienvenue sur Azriel Paradise', text: 'Connectez-vous pour suivre vos commandes, retrouver vos favoris et personnaliser votre compte.',
        action: html`<a class="btn primary" href="#/login">Se connecter</a><a class="btn" href="#/register">Créer un compte</a>` })}
      <div class="list narrow">
        <a class="list-row" href="#/settings"><span class="lead">${ic('settings')}</span><span class="grow"><span class="title">Paramètres</span><span class="sub sub-line">Apparence, accessibilité, aide</span></span><span class="chev">${ic('chev')}</span></a>
        ${u.role !== 'admin' ? html`<a class="list-row" href="#/contact"><span class="lead">${ic('help')}</span><span class="grow"><span class="title">Écrire à l’équipe Azriel Paradise</span><span class="sub sub-line">Signaler un problème, poser une question</span></span><span class="chev">${ic('chev')}</span></a>` : ''}
        <a class="list-row" href="#/help"><span class="lead">${ic('help')}</span><span class="grow"><span class="title">Aide et assistance</span></span><span class="chev">${ic('chev')}</span></a>
      </div>`);
    return;
  }
  let orderCount = '…';
  view.innerHTML = String(html`${pageHead('Mon profil', null)}
    <div class="narrow stack">
      <div class="card profile-head">${avatarHtml(u, 'lg')}
        <div class="min-0"><div class="title name-lg">${u.name || u.username}</div>
          <div class="muted small">@${u.username}${u.email ? ' · ' + u.email : ''}</div>
          <div class="row mt-6">
            <span class="status ${u.role === 'admin' ? 'processing' : 'active'}">${({ buyer: 'Acheteur', seller: 'Vendeur', admin: 'Administrateur' })[u.role]}</span>
            ${u.sellerStatus === 'pending' ? html`<span class="status pending">Demande vendeur en cours</span>` : ''}
          </div></div></div>
      <div class="stats"><a class="stat plain-link" href="#/orders"><div class="v" id="oc">${orderCount}</div><div class="k">Commandes</div></a>
        <a class="stat plain-link" href="#/favorites"><div class="v">${state.favoriteIds.size}</div><div class="k">Favoris</div></a></div>
      <div class="list">
        ${u.role === 'admin' ? html`<a class="list-row" href="#/admin"><span class="lead">${ic('chart')}</span><span class="grow"><span class="title">Administration</span><span class="sub sub-line">Utilisateurs, produits, commandes, paiements</span></span><span class="chev">${ic('chev')}</span></a>` : ''}
        ${u.role === 'seller' ? html`<a class="list-row" href="#/seller"><span class="lead">${ic('store')}</span><span class="grow"><span class="title">Espace vendeur</span><span class="sub sub-line">${u.shopName || 'Ma boutique'}</span></span><span class="chev">${ic('chev')}</span></a>` : ''}
        <a class="list-row" href="#/messages"><span class="lead">${ic('chat')}</span><span class="grow"><span class="title">Messages</span><span class="sub sub-line">Vos conversations avec les vendeurs et clients</span></span><span class="chev">${ic('chev')}</span></a>
        ${u.role === 'seller' ? html`<a class="list-row" href="#/boutique/${u.id}"><span class="lead">${ic('eye')}</span><span class="grow"><span class="title">Voir ma boutique publique</span>${u.shopVerified ? html`<span class="sub sub-line">Vendeur certifié</span>` : ''}</span><span class="chev">${ic('chev')}</span></a>` : ''}
        <a class="list-row" href="#/orders"><span class="lead">${ic('box')}</span><span class="grow"><span class="title">Mes commandes</span><span class="sub sub-line">Suivi, reçus, paiement</span></span><span class="chev">${ic('chev')}</span></a>
        <a class="list-row" href="#/favorites"><span class="lead">${ic('heart')}</span><span class="grow"><span class="title">Mes favoris</span></span><span class="chev">${ic('chev')}</span></a>
        <a class="list-row" href="#/notifications"><span class="lead">${ic('bell')}</span><span class="grow"><span class="title">Notifications</span>${state.unread ? html`<span class="sub sub-line">${state.unread} non lue(s)</span>` : ''}</span><span class="chev">${ic('chev')}</span></a>
        <a class="list-row" href="#/settings/account"><span class="lead">${ic('user')}</span><span class="grow"><span class="title">Informations personnelles</span></span><span class="chev">${ic('chev')}</span></a>
        <a class="list-row" href="#/settings"><span class="lead">${ic('settings')}</span><span class="grow"><span class="title">Paramètres</span><span class="sub sub-line">Sécurité, apparence, notifications, confidentialité…</span></span><span class="chev">${ic('chev')}</span></a>
        ${u.role === 'buyer' && u.sellerStatus !== 'pending' && u.sellerStatus !== 'revoked' ? html`<a class="list-row" href="#/settings/seller"><span class="lead">${ic('store')}</span><span class="grow"><span class="title">Devenir vendeur</span><span class="sub sub-line">Publiez vos produits après validation</span></span><span class="chev">${ic('chev')}</span></a>` : ''}
        <a class="list-row" href="#/help"><span class="lead">${ic('help')}</span><span class="grow"><span class="title">Aide et assistance</span></span><span class="chev">${ic('chev')}</span></a>
        <button class="list-row danger" type="button" id="logoutBtn"><span class="lead">${ic('logout')}</span><span class="grow"><span class="title">Se déconnecter</span></span></button>
      </div></div>`);
  view.querySelector('#logoutBtn').addEventListener('click', logout);
  try { view.querySelector('#oc').textContent = (await get('/api/orders')).orders.length; } catch { view.querySelector('#oc').textContent = '–'; }
}
