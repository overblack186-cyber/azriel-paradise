// Page Parametres complete.
// Ordinateur : menu lateral + zone principale. Mobile : liste des categories,
// puis une page par categorie avec bouton retour.
// Regle : chaque reglage affiche est reellement fonctionnel (enregistre en base
// pour un compte, ou localement pour un visiteur), sinon il est clairement
// marque "Indisponible" — aucun bouton factice.
import { get, post, put, patch, del, api } from '../api.js';
import { state, emit, applyMe, refreshNotifications, loadInfo, clearSession, hasShop } from '../store.js';
import { currentPrefs, savePrefs, resetDisplayPrefs, initPrefs } from '../prefs.js';
import { html, raw, ic, esc, fmtDate, toast, toastError, busy, formData, showErrors, clearErrors, confirmDialog, openModal, passwordField, setTitle, avatarHtml, emptyState, backButton } from '../ui.js';
import { go } from '../router.js';

const SECTIONS = [
  { id: 'account', title: 'Mon compte', sub: 'Photo, nom, e-mail, téléphone', icon: 'user', auth: true },
  { id: 'security', title: 'Sécurité', sub: 'Mot de passe, sessions, connexions', icon: 'lock', auth: true },
  { id: 'appearance', title: 'Apparence', sub: 'Thème, couleur, taille du texte', icon: 'palette' },
  { id: 'notifications', title: 'Notifications', sub: 'Commandes, favoris, offres', icon: 'bell', auth: true },
  { id: 'privacy', title: 'Confidentialité', sub: 'Données, consentements, cookies', icon: 'shield', auth: true },
  { id: 'shopping', title: 'Préférences d’achat', sub: 'Adresses, livraison, commandes', icon: 'bag', auth: true },
  { id: 'favorites', title: 'Favoris', sub: 'Vos produits enregistrés', icon: 'heart', auth: true },
  { id: 'seller', title: 'Paramètres vendeur', sub: 'Boutique, coordonnées, ventes', icon: 'store', auth: true, sellerOnly: true },
  { id: 'accessibility', title: 'Langue et accessibilité', sub: 'Langue, fuseau, contraste', icon: 'globe' },
  { id: 'help', title: 'Aide et assistance', sub: 'FAQ, support, signalement', icon: 'help' }
];

const isSeller = () => hasShop(state.user);
const visibleSections = () => SECTIONS.filter(s => !s.sellerOnly || isSeller());
const desktop = () => window.matchMedia('(min-width: 900px)').matches;

const unavailable = (why = 'Indisponible pour le moment') => html`<span class="unavailable">${ic('info')}${why}</span>`;

function toggle(name, checked, label, { disabled = false } = {}) {
  return html`<label class="switch"><input type="checkbox" role="switch" name="${name}" ${checked ? raw('checked') : ''} ${disabled ? raw('disabled') : ''} aria-label="${label}"><span></span></label>`;
}

function setting(title, sub, control) {
  return html`<div class="setting"><div class="grow"><div class="title">${title}</div>${sub ? html`<div class="sub">${sub}</div>` : ''}</div>${control || ''}</div>`;
}

function segmented(name, value, options, label) {
  return html`<div class="segmented" role="group" aria-label="${label}">${options.map(([v, l]) => html`<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${value === v}">${l}</button>`)}</div>`;
}

function loginPrompt() {
  return emptyState({ iconName: 'lock', title: 'Connexion requise', text: 'Ces réglages sont liés à votre compte et enregistrés de façon sécurisée.',
    action: html`<a class="btn primary" href="#/login?next=${encodeURIComponent(location.hash)}">Se connecter</a><a class="link-btn" href="#/register">Créer un compte</a>` });
}

// ============================================================ Page
export async function settings(view, params) {
  const sectionId = params.section || null;
  const sections = visibleSections();
  const section = SECTIONS.find(s => s.id === sectionId);

  // Sur ordinateur, /settings ouvre directement la premiere categorie.
  if (!section && desktop()) { go(`#/settings/${state.user ? 'account' : 'appearance'}`); return; }
  if (sectionId && !section) { go('#/settings'); return; }
  setTitle(section ? section.title : 'Paramètres');

  view.innerHTML = String(html`
    <div class="page-head">${backButton(section ? '#/settings' : '#/account')}<h1>${section && !desktop() ? section.title : 'Paramètres'}</h1></div>
    <div class="settings ${section ? 'has-section' : ''}">
      <nav class="settings-nav" aria-label="Catégories de paramètres">
        <div class="list">${sections.map(s => html`<a class="list-row" href="#/settings/${s.id}" ${s.id === sectionId ? raw('aria-current="page"') : ''}>
          <span class="lead">${ic(s.icon)}</span><span class="grow"><span class="title">${s.title}</span><span class="sub sub-line">${s.sub}</span></span><span class="chev">${ic('chev')}</span></a>`)}</div>
        ${state.user ? '' : html`<p class="small muted note-pad">Les réglages d’apparence s’appliquent à ce navigateur. Connectez-vous pour les retrouver sur tous vos appareils.</p>`}
      </nav>
      <section class="settings-content settings-section" id="settingsContent" aria-live="polite">
        ${section ? html`<h2 class="desktop-only">${section.title}</h2>` : ''}
        <div id="sectionBody"></div>
      </section>
    </div>`);
  if (!section) return;
  const body = view.querySelector('#sectionBody');
  if (section.auth && !state.user) { body.innerHTML = String(loginPrompt()); return; }
  try { await RENDER[section.id](body); } catch (e) { body.innerHTML = String(emptyState({ iconName: 'info', title: 'Chargement impossible', text: e.message })); }
}

// Enregistrement automatique des interrupteurs de preferences (avec retour arriere si refus).
function bindPrefToggles(root, map) {
  root.querySelectorAll('input[role="switch"]').forEach(inp => {
    const key = map[inp.name];
    if (!key) return;
    inp.addEventListener('change', async () => {
      inp.disabled = true;
      try { await savePrefs({ [key]: inp.checked }); toast('Préférence enregistrée'); } catch (e) { inp.checked = !inp.checked; toastError(e); } finally { inp.disabled = false; }
    });
  });
}

function bindSegments(root, onChange) {
  root.querySelectorAll('[data-seg]').forEach(b => b.addEventListener('click', async () => {
    const group = root.querySelectorAll(`[data-seg="${b.dataset.seg}"]`);
    const prev = [...group].find(x => x.getAttribute('aria-pressed') === 'true');
    group.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    try { await onChange(b.dataset.seg, b.dataset.v); toast('Préférence enregistrée'); } catch (e) {
      group.forEach(x => x.setAttribute('aria-pressed', String(x === prev))); toastError(e);
    }
  }));
}

const RENDER = {};

// ============================================================ 1. Mon compte
RENDER.account = async (body) => {
  const u = state.user;
  body.innerHTML = String(html`
    <h2>Photo de profil</h2>
    <div class="settings-group"><div class="setting">${avatarHtml(u, 'lg')}
      <div class="grow"><div class="title">${u.name || u.username}</div><div class="sub">JPEG, PNG ou WebP, 5 Mo maximum. L’image est recadrée et ses métadonnées supprimées.</div></div>
      <label class="btn sm" for="avatarFile">${ic('camera')} Changer</label><input id="avatarFile" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only">
      ${u.avatarUrl ? html`<button class="btn sm danger" type="button" id="avatarDel">Retirer</button>` : ''}
    </div></div>

    <h2>Informations personnelles</h2>
    <form class="settings-group" id="profileForm" novalidate><div class="setting block">
      <div class="form-grid two">
        <div class="field"><label for="firstName">Prénom</label><input id="firstName" name="firstName" autocomplete="given-name" maxlength="60" value="${u.firstName || ''}"></div>
        <div class="field"><label for="lastName">Nom</label><input id="lastName" name="lastName" autocomplete="family-name" maxlength="60" value="${u.lastName || ''}"></div>
      </div>
      <div class="field"><label for="phone">Numéro de téléphone</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${u.phone || ''}" placeholder="+225 01 02 03 04 05"></div>
      <div class="field"><span class="label">Nom d’utilisateur</span><input value="${u.username}" disabled aria-label="Nom d’utilisateur"><span class="hint">Identifiant de connexion, non modifiable.</span></div>
      <button class="btn primary" type="submit">Enregistrer</button>
    </div></form>

    <h2>Adresse e-mail</h2>
    <div class="settings-group">${setting(u.email || 'Aucune adresse', 'Utilisée pour la connexion et la récupération du mot de passe.', html`<button class="btn sm" type="button" id="emailBtn">${ic('edit')} Modifier</button>`)}</div>

    <h2>Mot de passe</h2>
    <div class="settings-group">
      ${setting('Changer le mot de passe', 'Depuis la rubrique Sécurité.', html`<a class="btn sm" href="#/settings/security">Ouvrir</a>`)}
      ${setting('Mot de passe oublié', 'Récupération par e-mail ou via le support.', html`<a class="btn sm" href="#/forgot">Récupérer</a>`)}
    </div>

    <h2>Mes données</h2>
    <div class="settings-group">
      ${setting('Télécharger mes données', 'Fichier JSON : compte, préférences, adresses, favoris, commandes, historique.', html`<button class="btn sm" type="button" id="exportBtn">${ic('download')} Télécharger</button>`)}
      ${setting('Supprimer mon compte', 'Vos données personnelles sont effacées. Les commandes sont conservées de façon anonyme (obligations comptables).', u.role === 'admin' ? unavailable('Non disponible pour un administrateur') : html`<button class="btn sm danger" type="button" id="deleteBtn">${ic('trash')} Supprimer</button>`)}
    </div>`);

  const file = body.querySelector('#avatarFile');
  file.addEventListener('change', async () => {
    if (!file.files[0]) return;
    const fd = new FormData(); fd.append('images', file.files[0]);
    try { const r = await post('/api/account/avatar', fd); state.user = r.user; emit(); toast('Photo de profil mise à jour'); RENDER.account(body); } catch (e) { toastError(e); }
  });
  const avDel = body.querySelector('#avatarDel');
  if (avDel) avDel.addEventListener('click', () => busy(avDel, async () => {
    try { const r = await del('/api/account/avatar'); state.user = r.user; emit(); toast('Photo retirée'); RENDER.account(body); } catch (e) { toastError(e); }
  }));

  const pf = body.querySelector('#profileForm');
  pf.addEventListener('submit', (e) => {
    e.preventDefault();
    busy(pf.querySelector('[type=submit]'), async () => {
      clearErrors(pf);
      try { const r = await patch('/api/account/profile', formData(pf)); state.user = r.user; emit(); toast('Informations enregistrées'); } catch (err) { showErrors(pf, err); }
    });
  });

  body.querySelector('#emailBtn').addEventListener('click', () => {
    const m = openModal(html`<h2>Modifier l’adresse e-mail</h2><form id="emForm" novalidate>
      <div class="field"><label for="newEmail">Nouvelle adresse</label><input id="newEmail" name="email" type="email" autocomplete="email" required></div>
      ${passwordField({ name: 'password', id: 'emPw', label: 'Mot de passe actuel (confirmation)' })}
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: 'Modifier l’adresse e-mail' });
    const f = m.el.querySelector('form');
    f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
      try { const r = await patch('/api/account/email', formData(f)); state.user = r.user; emit(); m.close(); toast('Adresse e-mail modifiée'); RENDER.account(body); } catch (err) { showErrors(f, err); }
    }); });
  });

  body.querySelector('#exportBtn').addEventListener('click', (e) => busy(e.currentTarget, async () => {
    try {
      const res = await api('GET', '/api/account/export', undefined, { raw: true });
      if (!res.ok) throw new Error('Export impossible.');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `azriel-paradise-mes-donnees.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Export téléchargé');
    } catch (err) { toastError(err); }
  }));

  const delBtn = body.querySelector('#deleteBtn');
  if (delBtn) delBtn.addEventListener('click', () => {
    const m = openModal(html`<h2>Supprimer définitivement mon compte</h2>
      <p class="muted">Vos informations personnelles, favoris, adresses et sessions seront effacés. Cette action est irréversible.</p>
      <form id="delForm" novalidate>${passwordField({ name: 'password', id: 'delPw', label: 'Mot de passe (confirmation)' })}
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn danger" type="submit">Supprimer mon compte</button></div></form>`, { label: 'Supprimer mon compte' });
    const f = m.el.querySelector('form');
    f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
      try { await del('/api/account', formData(f)); m.close(); clearSession(); initPrefs(); toast('Compte supprimé'); go('#/'); } catch (err) { showErrors(f, err); }
    }); });
  });
};

// ============================================================ 2. Securite
RENDER.security = async (body) => {
  const [{ sessions }, { logins }] = await Promise.all([get('/api/account/sessions'), get('/api/account/logins')]);
  const others = sessions.filter(s => !s.current).length;
  const device = (ua) => {
    if (!ua) return 'Appareil inconnu';
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : '';
    const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur';
    return os ? `${br} · ${os}` : br;
  };
  const reasons = { password: 'mot de passe incorrect', locked: 'compte verrouillé', suspended: 'compte suspendu', banned: 'compte banni' };
  body.innerHTML = String(html`
    <h2>Modifier le mot de passe</h2>
    <form class="settings-group" id="pwForm" novalidate><div class="setting block">
      ${passwordField({ name: 'currentPassword', id: 'curPw', label: 'Mot de passe actuel' })}
      ${passwordField({ name: 'newPassword', id: 'newPw', label: 'Nouveau mot de passe (8 caractères minimum)', autocomplete: 'new-password', minlength: 8 })}
      <p class="hint">Vos autres appareils seront déconnectés automatiquement.</p>
      <button class="btn primary" type="submit">Modifier le mot de passe</button>
    </div></form>

    <h2>Authentification à deux facteurs</h2>
    <div class="settings-group">${setting('Double authentification', 'Code de vérification en plus du mot de passe.', unavailable('Bientôt disponible'))}</div>

    <h2>Sessions actives</h2>
    <div class="settings-group">
      ${sessions.map(s => html`<div class="setting"><div class="grow"><div class="title">${device(s.userAgent)}${s.current ? html` <span class="status active">Cet appareil</span>` : ''}</div>
        <div class="sub">Dernière activité : ${fmtDate(s.lastSeenAt)} · connecté le ${fmtDate(s.createdAt, { time: false })}${s.ip ? ' · IP ' + s.ip : ''}</div></div>
        ${s.current ? '' : html`<button class="remove-x" type="button" data-revoke="${s.id}" aria-label="Déconnecter cet appareil">${ic('x')}</button>`}</div>`)}
      ${setting('Déconnecter les autres appareils', others ? `${others} autre(s) session(s) active(s).` : 'Aucune autre session active.', html`<button class="btn sm danger" type="button" id="revokeAll" ${others ? '' : raw('disabled')}>Déconnecter</button>`)}
    </div>

    <h2>Historique des connexions</h2>
    <div class="settings-group">${logins.length ? logins.map(l => html`<div class="setting"><span class="status ${l.success ? 'active' : 'cancelled'}">${l.success ? 'Réussie' : 'Échouée'}</span>
      <div class="grow"><div class="title">${device(l.user_agent)}</div><div class="sub">${fmtDate(l.created_at)}${l.ip ? ' · IP ' + l.ip : ''}${!l.success && l.reason ? ' · ' + (reasons[l.reason] || l.reason) : ''}</div></div></div>`)
      : setting('Aucune connexion enregistrée', '', '')}</div>

    <h2>Alertes de sécurité</h2>
    <div class="settings-group">${setting('Alertes de sécurité', 'Nouvel appareil, changement de mot de passe ou d’e-mail, verrouillage après échecs. Toujours actives pour votre protection.', toggle('sec', true, 'Alertes de sécurité', { disabled: true }))}</div>`);

  const pw = body.querySelector('#pwForm');
  pw.addEventListener('submit', (e) => { e.preventDefault(); busy(pw.querySelector('[type=submit]'), async () => {
    clearErrors(pw);
    try { const r = await post('/api/account/password', formData(pw)); toast(r.otherSessionsClosed ? `Mot de passe modifié · ${r.otherSessionsClosed} appareil(s) déconnecté(s)` : 'Mot de passe modifié'); RENDER.security(body); } catch (err) { showErrors(pw, err); }
  }); });
  body.querySelectorAll('[data-revoke]').forEach(b => b.addEventListener('click', () => busy(b, async () => {
    try { await del(`/api/account/sessions/${b.dataset.revoke}`); toast('Appareil déconnecté'); RENDER.security(body); } catch (e) { toastError(e); }
  })));
  const all = body.querySelector('#revokeAll');
  all.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Déconnecter les autres appareils ?', message: 'Ils devront se reconnecter avec votre mot de passe.', confirmLabel: 'Déconnecter', danger: true });
    if (!ok) return;
    busy(all, async () => { try { const r = await del('/api/account/sessions'); toast(`${r.closed} appareil(s) déconnecté(s)`); RENDER.security(body); } catch (e) { toastError(e); } });
  });
};

// ============================================================ 3. Apparence
const ACCENTS = [['ocean', 'Bleu Azriel (d’origine)', '#3b82f6'], ['emerald', 'Émeraude', '#10b981'], ['rose', 'Rose', '#ec4899'], ['purple', 'Violet', '#8b5cf6'], ['amber', 'Ambre', '#f59e0b'], ['pearl', 'Perle', '#94a3b8']];
RENDER.appearance = async (body) => {
  const p = currentPrefs();
  body.innerHTML = String(html`
    <h2>Thème</h2>
    <div class="settings-group"><div class="setting block">
      ${segmented('theme', p.theme, [['dark', 'Sombre'], ['light', 'Clair'], ['system', 'Automatique']], 'Thème')}
      <p class="hint">« Automatique » suit le réglage de votre appareil.</p></div></div>
    <h2>Couleur principale</h2>
    <div class="settings-group"><div class="setting block">
      <div class="swatches" role="group" aria-label="Couleur principale">${ACCENTS.map(([v, l, c]) => html`<button class="swatch" type="button" data-accent="${v}" aria-pressed="${p.accent === v}" aria-label="${l}" title="${l}"></button>`)}</div>
      <p class="hint">Le bleu d’origine d’Azriel Paradise est la couleur par défaut.</p></div></div>
    <h2>Taille du texte</h2>
    <div class="settings-group"><div class="setting block">${segmented('textSize', p.textSize, [['normal', 'Normale'], ['large', 'Grande'], ['xlarge', 'Très grande']], 'Taille du texte')}</div></div>
    <h2>Animations et navigation</h2>
    <div class="settings-group">
      <div class="setting block"><div class="title">Réduire les animations</div><div class="sub mb-8">« Système » respecte le réglage d’accessibilité de votre appareil.</div>
        ${segmented('reduceMotion', p.reduceMotion, [['system', 'Système'], ['on', 'Réduites'], ['off', 'Normales']], 'Réduire les animations')}</div>
      ${setting('Libellés de la barre du bas', 'Afficher « Accueil », « Favoris »… sous les icônes.', toggle('navLabels', p.navLabels !== false, 'Libellés de la barre du bas'))}
    </div>
    <h2>Restauration</h2>
    <div class="settings-group">${setting('Paramètres d’affichage par défaut', 'Thème sombre, bleu d’origine, texte normal. Vos notifications et consentements ne sont pas modifiés.', html`<button class="btn sm" type="button" id="resetBtn">Restaurer</button>`)}</div>`);
  bindSegments(body, (k, v) => savePrefs({ [k]: v }));
  body.querySelectorAll('[data-accent]').forEach(b => b.addEventListener('click', async () => {
    const all = body.querySelectorAll('[data-accent]');
    const prev = [...all].find(x => x.getAttribute('aria-pressed') === 'true');
    all.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    try { await savePrefs({ accent: b.dataset.accent }); toast('Couleur enregistrée'); } catch (e) { all.forEach(x => x.setAttribute('aria-pressed', String(x === prev))); toastError(e); }
  }));
  bindPrefToggles(body, { navLabels: 'navLabels' });
  const rb = body.querySelector('#resetBtn');
  rb.addEventListener('click', () => busy(rb, async () => {
    try { await resetDisplayPrefs(); toast('Affichage par défaut restauré'); RENDER.appearance(body); } catch (e) { toastError(e); }
  }));
};

// ============================================================ 4. Notifications
RENDER.notifications = async (body) => {
  const p = currentPrefs();
  body.innerHTML = String(html`
    <h2>Dans l’application</h2>
    <div class="settings-group">
      ${setting('Commandes, paiements et livraisons', 'Confirmation, paiement validé, expédition, livraison.', toggle('notifOrders', p.notifOrders, 'Commandes, paiements et livraisons'))}
      ${isSeller() ? setting('Ventes et activité vendeur', 'Nouvelle vente payée, décisions de l’administration sur vos produits.', toggle('notifSeller', p.notifSeller, 'Ventes et activité vendeur')) : ''}
      ${setting('Alertes favoris', 'Baisse de prix ou retour en stock d’un produit de vos favoris.', toggle('notifFavorites', p.notifFavorites, 'Alertes favoris'))}
      ${setting('Alertes de sécurité', 'Toujours actives (connexion inhabituelle, mot de passe modifié…).', toggle('sec', true, 'Alertes de sécurité', { disabled: true }))}
    </div>
    <h2>Offres commerciales</h2>
    <div class="settings-group">
      ${setting('Promotions et offres', p.marketingConsentAt ? `Consentement donné le ${fmtDate(p.marketingConsentAt)}. Vous pouvez le retirer à tout moment.` : 'Désactivé par défaut : nous ne vous envoyons des offres qu’avec votre accord.', toggle('notifPromos', p.notifPromos, 'Promotions et offres'))}
    </div>
    <h2>Autres canaux</h2>
    <div class="settings-group">
      ${setting('Notifications par e-mail', 'Envoi des notifications par e-mail.', unavailable())}
      ${setting('Notifications push', 'Alertes sur l’écran de votre téléphone.', unavailable())}
    </div>
    <p class="hint">Les messages essentiels (sécurité, validation de compte vendeur) sont toujours envoyés.</p>`);
  bindPrefToggles(body, { notifOrders: 'notifOrders', notifSeller: 'notifSeller', notifFavorites: 'notifFavorites', notifPromos: 'notifPromos' });
  body.querySelector('[name="notifPromos"]').addEventListener('change', () => setTimeout(() => RENDER.notifications(body), 400));
};

// ============================================================ 5. Confidentialite
RENDER.privacy = async (body) => {
  const p = currentPrefs();
  const u = state.user;
  body.innerHTML = String(html`
    <h2>Visibilité du profil</h2>
    <div class="settings-group">
      ${setting('Profil acheteur', 'Votre profil acheteur n’est jamais public : seuls vous et l’administration y avez accès.', html`<span class="status active">Privé</span>`)}
      ${hasShop(u) ? setting('Boutique', `Le nom et la description de votre boutique (« ${u.shopName || ''} ») sont visibles sur vos produits.`, html`<a class="btn sm" href="#/settings/seller">Gérer</a>`) : ''}
    </div>
    <h2>Consentements</h2>
    <div class="settings-group">
      ${setting('Personnalisation', 'Enregistrer mes recherches et les produits consultés pour améliorer mes recommandations. Désactivé : plus rien n’est enregistré.', toggle('personalization', p.personalization, 'Personnalisation'))}
      ${setting('Offres commerciales', p.notifPromos ? `Accordé le ${fmtDate(p.marketingConsentAt)}` : 'Non accordé', html`<a class="btn sm" href="#/settings/notifications">Modifier</a>`)}
    </div>
    <h2>Cookies</h2>
    <div class="settings-group">
      ${setting('Cookie de session (essentiel)', 'Garde votre connexion active. Protégé (HttpOnly), sans publicité ni pistage.', html`<span class="status active">Nécessaire</span>`)}
      ${setting('Stockage local', 'Préférences d’affichage et panier visiteur, conservés uniquement dans ce navigateur.', html`<span class="status active">Nécessaire</span>`)}
      ${setting('Cookies publicitaires ou de mesure d’audience', 'Azriel Paradise n’en utilise aucun.', html`<span class="status">Aucun</span>`)}
    </div>
    <h2>Contrôle de mes données</h2>
    <div class="settings-group">
      ${setting('Effacer mon historique', 'Recherches et produits consultés.', html`<button class="btn sm" type="button" id="histBtn">Effacer</button>`)}
      ${setting('Exporter mes données', 'Téléchargement au format JSON.', html`<a class="btn sm" href="#/settings/account">Ouvrir</a>`)}
      ${setting('Supprimer mon compte', 'Depuis la rubrique Mon compte.', html`<a class="btn sm danger" href="#/settings/account">Ouvrir</a>`)}
      ${setting('Politique de confidentialité', '', html`<a class="btn sm" href="#/legal/privacy">Lire</a>`)}
    </div>`);
  bindPrefToggles(body, { personalization: 'personalization' });
  const hb = body.querySelector('#histBtn');
  hb.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Effacer votre historique ?', message: 'Vos recherches et produits consultés seront supprimés.', confirmLabel: 'Effacer', danger: true });
    if (ok) busy(hb, async () => { try { await del('/api/account/history'); toast('Historique effacé'); } catch (e) { toastError(e); } });
  });
};

// ============================================================ 6. Achats
RENDER.shopping = async (body) => {
  const [{ addresses }, { modes }] = await Promise.all([get('/api/account/addresses'), get('/api/orders/shipping-modes')]);
  const u = state.user;
  body.innerHTML = String(html`
    <h2>Adresses de livraison</h2>
    <div class="settings-group">
      ${addresses.length ? addresses.map(a => html`<div class="setting"><div class="grow"><div class="title">${a.label} ${a.is_default ? html`<span class="status active">Principale</span>` : ''}</div>
        <div class="sub">${a.recipient} · ${a.phone}<br>${a.line}, ${a.city}</div></div>
        ${a.is_default ? '' : html`<button class="btn sm" type="button" data-default="${a.id}">Principale</button>`}
        <button class="btn sm" type="button" data-edit="${a.id}">${ic('edit')}<span class="sr-only">Modifier</span></button>
        <button class="remove-x" type="button" data-del="${a.id}" aria-label="Supprimer l’adresse ${a.label}">${ic('x')}</button></div>`)
      : setting('Aucune adresse enregistrée', 'Ajoutez une adresse pour la retrouver lors de vos commandes.', '')}
      <div class="setting"><button class="btn primary" type="button" id="addAddr">${ic('plus')} Ajouter une adresse</button></div>
    </div>
    <h2>Livraison</h2>
    <form class="settings-group" id="delivForm"><div class="setting block"><div class="field"><label for="preferredDelivery">Mode de livraison préféré</label>
      <select id="preferredDelivery" name="preferredDelivery"><option value="">Aucune préférence</option>${modes.map(m => html`<option value="${m.id}" ${u.preferredDelivery === m.id ? raw('selected') : ''}>${m.label}</option>`)}</select>
      <span class="hint">Présélectionné lors de vos prochaines commandes.</span></div></div></form>
    <h2>Langue et devise</h2>
    <div class="settings-group">
      ${setting('Langue', 'Seule langue proposée actuellement.', html`<span class="status">Français</span>`)}
      ${setting('Devise', 'Paiements en franc CFA (XOF) via Wave.', html`<span class="status">FCFA</span>`)}
    </div>
    <h2>Paiement</h2>
    <div class="settings-group">${setting('Moyens de paiement enregistrés', 'Chaque paiement est effectué directement dans Wave ; aucune donnée bancaire n’est conservée par Azriel Paradise.', unavailable('Non proposé'))}</div>
    <h2>Commandes</h2>
    <div class="settings-group">${setting('Historique des commandes', 'Suivi, reçus et paiement.', html`<a class="btn sm" href="#/orders">Voir</a>`)}</div>`);

  const sel = body.querySelector('#preferredDelivery');
  sel.addEventListener('change', async () => {
    try { const r = await patch('/api/account/profile', { preferredDelivery: sel.value }); state.user = r.user; emit(); toast('Préférence de livraison enregistrée'); } catch (e) { toastError(e); }
  });
  const byId = new Map(addresses.map(a => [String(a.id), a]));
  const openForm = (a) => {
    const m = openModal(html`<h2>${a ? 'Modifier l’adresse' : 'Nouvelle adresse'}</h2><form novalidate>
      <div class="field"><label for="aLabel">Nom de l’adresse</label><input id="aLabel" name="label" required maxlength="40" placeholder="Maison, Bureau…" value="${a ? a.label : ''}"></div>
      <div class="field"><label for="aRec">Destinataire</label><input id="aRec" name="recipient" required autocomplete="name" value="${a ? a.recipient : (u.name || '')}"></div>
      <div class="field"><label for="aPhone">Téléphone</label><input id="aPhone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" value="${a ? a.phone : (u.phone || '')}"></div>
      <div class="field"><label for="aLine">Adresse</label><input id="aLine" name="line" required autocomplete="street-address" placeholder="Quartier, rue, repère" value="${a ? a.line : ''}"></div>
      <div class="field"><label for="aCity">Ville</label><input id="aCity" name="city" required autocomplete="address-level2" value="${a ? a.city : 'Abidjan'}"></div>
      <label class="row"><input type="checkbox" name="isDefault" ${a && a.is_default ? raw('checked') : ''}> Adresse principale</label>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: 'Adresse' });
    const f = m.el.querySelector('form');
    f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
      try {
        if (a) await put(`/api/account/addresses/${a.id}`, formData(f)); else await post('/api/account/addresses', formData(f));
        m.close(); toast('Adresse enregistrée'); RENDER.shopping(body);
      } catch (err) { showErrors(f, err); }
    }); });
  };
  body.querySelector('#addAddr').addEventListener('click', () => openForm(null));
  body.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openForm(byId.get(b.dataset.edit))));
  body.querySelectorAll('[data-default]').forEach(b => b.addEventListener('click', () => busy(b, async () => {
    try { await post(`/api/account/addresses/${b.dataset.default}/default`); toast('Adresse principale modifiée'); RENDER.shopping(body); } catch (e) { toastError(e); }
  })));
  body.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Supprimer cette adresse ?', message: byId.get(b.dataset.del).line, confirmLabel: 'Supprimer', danger: true });
    if (ok) busy(b, async () => { try { await del(`/api/account/addresses/${b.dataset.del}`); toast('Adresse supprimée'); RENDER.shopping(body); } catch (e) { toastError(e); } });
  }));
};

// ============================================================ 7. Favoris
RENDER.favorites = async (body) => {
  const { products } = await get('/api/favorites');
  const p = currentPrefs();
  body.innerHTML = String(html`
    <div class="settings-group">
      ${setting('Mes favoris', `${products.length} produit(s) enregistré(s).`, html`<a class="btn sm primary" href="#/favorites">Consulter</a>`)}
      ${setting('Ajouter ou retirer', 'Touchez le cœur sur une fiche produit ou la croix dans la liste des favoris.', '')}
      ${setting('Synchronisation', 'Vos favoris sont liés à votre compte : ils sont identiques sur tous vos appareils.', html`<span class="status active">Active</span>`)}
      ${setting('Alertes prix et disponibilité', p.notifFavorites ? 'Activées : vous êtes prévenu des baisses de prix et retours en stock.' : 'Désactivées.', html`<a class="btn sm" href="#/settings/notifications">Régler</a>`)}
      ${products.length ? setting('Vider mes favoris', 'Retire tous les produits de la liste.', html`<button class="btn sm danger" type="button" id="clearFav">Tout retirer</button>`) : ''}
    </div>`);
  const c = body.querySelector('#clearFav');
  if (c) c.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Retirer tous vos favoris ?', message: `${products.length} produit(s) seront retirés.`, confirmLabel: 'Tout retirer', danger: true });
    if (ok) busy(c, async () => { try { await del('/api/favorites'); state.favoriteIds = new Set(); emit(); toast('Favoris vidés'); RENDER.favorites(body); } catch (e) { toastError(e); } });
  });
};

// ============================================================ 8. Vendeur
RENDER.seller = async (body) => {
  const u = state.user;
  if (!hasShop(u)) {
    // Non-vendeur : demande d'ouverture de boutique (validee par un administrateur).
    if (u.role === 'admin') { body.innerHTML = String(emptyState({ iconName: 'store', title: 'Compte administrateur', text: 'Un compte administrateur ne peut pas ouvrir de boutique.' })); return; }
    if (u.sellerStatus === 'pending') { body.innerHTML = String(emptyState({ iconName: 'clock', title: 'Demande en cours d’examen', text: `Boutique « ${u.shopName || ''} ». Vous serez notifié dès qu’un administrateur aura validé votre demande.` })); return; }
    if (u.sellerStatus === 'revoked') { body.innerHTML = String(emptyState({ iconName: 'info', title: 'Droits vendeur retirés', text: 'Contactez l’administration depuis la rubrique Aide.' })); return; }
    body.innerHTML = String(html`<h2>Devenir vendeur</h2><form class="settings-group" id="reqForm" novalidate><div class="setting block">
      ${u.sellerStatus === 'rejected' ? html`<div class="form-error">Votre précédente demande a été refusée. Vous pouvez en envoyer une nouvelle.</div>` : ''}
      <p class="muted">Votre demande sera examinée par l’administration. Une fois validée, vous pourrez publier et gérer vos produits.</p>
      <div class="field"><label for="shopName">Nom de la boutique</label><input id="shopName" name="shopName" required minlength="2" maxlength="80"></div>
      <div class="field"><label for="shopDescription">Description (facultatif)</label><textarea id="shopDescription" name="shopDescription" maxlength="1000"></textarea></div>
      <button class="btn primary" type="submit">Envoyer ma demande</button></div></form>`);
    const f = body.querySelector('#reqForm');
    f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
      clearErrors(f);
      try { const r = await post('/api/account/seller-request', formData(f)); state.user = r.user; emit(); toast(r.message); RENDER.seller(body); } catch (err) { showErrors(f, err); }
    }); });
    return;
  }
  body.innerHTML = String(html`
    <h2>Boutique</h2>
    <div class="settings-group"><div class="setting">
      <span class="avatar lg">${u.shopLogoUrl ? html`<img src="${safeImg(u.shopLogoUrl) || u.shopLogoUrl}" alt="" loading="lazy" decoding="async" width="92" height="92">` : ic('store')}</span>
      <div class="grow"><div class="title">Logo de la boutique</div><div class="sub">Image carrée recommandée, 5 Mo maximum.</div></div>
      <label class="btn sm" for="logoFile">${ic('camera')} Changer</label><input id="logoFile" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only">
      ${u.shopLogoUrl ? html`<button class="btn sm danger" type="button" id="logoDel">Retirer</button>` : ''}
    </div></div>
    <form class="settings-group" id="shopForm" novalidate><div class="setting block">
      <div class="field"><label for="shopName">Nom de la boutique</label><input id="shopName" name="shopName" required maxlength="80" value="${u.shopName || ''}"></div>
      <div class="field"><label for="shopDescription">Description</label><textarea id="shopDescription" name="shopDescription" maxlength="1000">${u.shopDescription || ''}</textarea></div>
      <div class="form-grid two">
        <div class="field"><label for="shopPhone">Téléphone professionnel</label><input id="shopPhone" name="shopPhone" type="tel" inputmode="tel" value="${u.shopPhone || ''}"></div>
        <div class="field"><label for="shopEmail">E-mail professionnel</label><input id="shopEmail" name="shopEmail" type="email" value="${u.shopEmail || ''}"></div>
      </div>
      <div class="field"><label for="shopPreparationDays">Délai de préparation des commandes (jours)</label><input id="shopPreparationDays" name="shopPreparationDays" type="number" min="0" max="60" inputmode="numeric" value="${u.shopPreparationDays ?? ''}"></div>
      <button class="btn primary" type="submit">Enregistrer</button></div></form>
    <h2>Activité</h2>
    <div class="settings-group">
      ${setting('Fermeture temporaire', u.shopClosed ? 'Boutique fermée : vos produits sont masqués du catalogue.' : 'Masque tous vos produits du catalogue sans les supprimer.', toggle('shopClosed', u.shopClosed, 'Fermeture temporaire de la boutique'))}
      ${setting('Gestion des produits', 'Ajouter, modifier, photos, stock.', html`<a class="btn sm primary" href="#/seller">Ouvrir l’espace vendeur</a>`)}
      ${setting('Notifications de ventes', 'Réglées dans Notifications.', html`<a class="btn sm" href="#/settings/notifications">Régler</a>`)}
      ${setting('Informations de versement', 'Les reversements aux vendeurs sont gérés directement avec l’administration ; aucune coordonnée bancaire n’est stockée sur le site.', unavailable('Géré par l’administration'))}
    </div>`);
  const logo = body.querySelector('#logoFile');
  logo.addEventListener('change', async () => {
    if (!logo.files[0]) return;
    const fd = new FormData(); fd.append('images', logo.files[0]);
    try { const r = await post('/api/seller/logo', fd); state.user = r.user; emit(); toast('Logo mis à jour'); RENDER.seller(body); } catch (e) { toastError(e); }
  });
  const ld = body.querySelector('#logoDel');
  if (ld) ld.addEventListener('click', () => busy(ld, async () => { try { const r = await del('/api/seller/logo'); state.user = r.user; emit(); toast('Logo retiré'); RENDER.seller(body); } catch (e) { toastError(e); } }));
  const f = body.querySelector('#shopForm');
  f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
    clearErrors(f);
    const d = formData(f);
    d.shopPreparationDays = d.shopPreparationDays === '' ? undefined : Number(d.shopPreparationDays);
    try { const r = await patch('/api/seller/profile', d); state.user = r.user; emit(); toast('Boutique enregistrée'); } catch (err) { showErrors(f, err); }
  }); });
  const closed = body.querySelector('[name="shopClosed"]');
  closed.addEventListener('change', async () => {
    closed.disabled = true;
    try { const r = await patch('/api/seller/profile', { shopClosed: closed.checked }); state.user = r.user; emit(); toast(closed.checked ? 'Boutique fermée temporairement' : 'Boutique rouverte'); RENDER.seller(body); } catch (e) { closed.checked = !closed.checked; toastError(e); } finally { closed.disabled = false; }
  });
};

// ============================================================ 9. Langue et accessibilite
RENDER.accessibility = async (body) => {
  const p = currentPrefs();
  const zones = [['Africa/Abidjan', 'Abidjan (GMT)'], ['Africa/Dakar', 'Dakar (GMT)'], ['Africa/Lagos', 'Lagos (GMT+1)'], ['Europe/Paris', 'Paris'], ['UTC', 'UTC']];
  body.innerHTML = String(html`
    <h2>Langue et région</h2>
    <div class="settings-group">
      ${setting('Langue de l’interface', 'Le site est disponible en français uniquement pour le moment.', html`<span class="status">Français</span>`)}
      ${setting('Pays', 'Livraison disponible en Côte d’Ivoire pour le moment.', html`<span class="status">Côte d’Ivoire</span>`)}
      <div class="setting block"><div class="field"><label for="tz">Fuseau horaire</label><select id="tz">${zones.map(([v, l]) => html`<option value="${v}" ${p.timezone === v ? raw('selected') : ''}>${l}</option>`)}</select><span class="hint">Utilisé pour afficher les dates de vos commandes et connexions.</span></div></div>
      <div class="setting block"><div class="title mb-8">Format de date</div>
        ${segmented('dateFormat', p.dateFormat, [['short', 'Court (16/10/2026)'], ['long', 'Long (vendredi 16 octobre 2026)']], 'Format de date')}</div>
    </div>
    <h2>Lisibilité</h2>
    <div class="settings-group">
      ${setting('Contraste élevé', 'Bordures et textes secondaires plus marqués.', toggle('highContrast', p.highContrast, 'Contraste élevé'))}
      ${setting('Taille du texte', 'Réglée dans Apparence.', html`<a class="btn sm" href="#/settings/appearance">Régler</a>`)}
    </div>
    <h2>Navigation</h2>
    <div class="settings-group">
      ${setting('Navigation au clavier', 'Tab / Maj+Tab pour parcourir, Entrée pour activer, Échap pour fermer une fenêtre. Un lien « Aller au contenu » apparaît en premier.', html`<span class="status active">Prise en charge</span>`)}
      ${setting('Lecteurs d’écran', 'Libellés sur tous les boutons, annonces des confirmations et erreurs.', html`<span class="status active">Prise en charge</span>`)}
    </div>`);
  const tz = body.querySelector('#tz');
  tz.addEventListener('change', async () => { try { await savePrefs({ timezone: tz.value }); toast('Fuseau horaire enregistré'); } catch (e) { toastError(e); } });
  bindSegments(body, (k, v) => savePrefs({ [k]: v }));
  bindPrefToggles(body, { highContrast: 'highContrast' });
};

// ============================================================ 10. Aide
const FAQ = [
  ['Comment payer ma commande ?', 'Le paiement se fait via Wave. Après la commande, ouvrez-la dans « Mes commandes » et touchez « Payer via Wave ». Envoyez ensuite la preuve sur WhatsApp : la commande passe à « Payée » après vérification.'],
  ['Quels sont les délais de livraison ?', 'Avion Premium : 3 à 7 jours · Avion Économique : 10 à 30 jours · Bateau Premium : 30 à 45 jours · Bateau Économique : 45 à 60 jours.'],
  ['Pourquoi l’Avion Économique est-il refusé ?', 'Ce mode n’accepte pas les téléphones ni les ordinateurs. Choisissez un autre mode pour ces articles.'],
  ['Puis-je annuler une commande ?', 'Oui, tant qu’elle est en attente de paiement, depuis sa page. Ensuite, contactez le support.'],
  ['Comment devenir vendeur ?', 'Depuis Profil > Devenir vendeur. Un administrateur examine votre demande avant l’ouverture de votre boutique.'],
  ['J’ai oublié mon mot de passe', 'Utilisez « Mot de passe oublié » sur la page de connexion, ou contactez le support pour recevoir un lien sécurisé.']
];
RENDER.help = async (body) => {
  const info = await loadInfo();
  const wa = info.supportWhatsapp ? String(info.supportWhatsapp).replace(/\D/g, '') : null;
  body.innerHTML = String(html`
    <h2>Questions fréquentes</h2>
    <div class="settings-group">${FAQ.map(([q, a]) => html`<details class="setting block"><summary class="title summary-toggle">${q}</summary><p class="sub mt-8 mb-0">${a}</p></details>`)}</div>
    <h2>Contacter le support</h2>
    <div class="settings-group">
      ${setting('WhatsApp', 'Réponse rapide pendant les heures d’ouverture.', wa ? html`<a class="btn sm whatsapp" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent('Bonjour Azriel Paradise !')}">${ic('chat')} Écrire</a>` : unavailable('Non configuré'))}
      ${info.supportEmail ? setting('E-mail', info.supportEmail, html`<a class="btn sm" href="mailto:${info.supportEmail}">Écrire</a>`) : ''}
    </div>
    <h2>Signaler un problème</h2>
    <div id="reportBox"></div>
    <h2>Informations légales</h2>
    <div class="settings-group">
      ${setting('Conditions générales d’utilisation', '', html`<a class="btn sm" href="#/legal/terms">Lire</a>`)}
      ${setting('Politique de confidentialité', '', html`<a class="btn sm" href="#/legal/privacy">Lire</a>`)}
      ${setting('Version du site', `Azriel Paradise ${info.version || ''}`, '')}
    </div>`);
  const box = body.querySelector('#reportBox');
  if (!state.user) {
    box.innerHTML = String(html`<div class="settings-group">${setting('Connexion requise', 'Connectez-vous pour envoyer un signalement et suivre sa résolution, ou écrivez-nous sur WhatsApp.', html`<a class="btn sm" href="#/login?next=%23%2Fsettings%2Fhelp">Se connecter</a>`)}</div>`);
    return;
  }
  const { reports } = await get('/api/account/reports');
  box.innerHTML = String(html`<form class="settings-group" id="repForm" novalidate><div class="setting block">
      <div class="field"><label for="repCat">Sujet</label><select id="repCat" name="category">
        <option value="bug">Problème technique</option><option value="order">Commande</option><option value="payment">Paiement</option><option value="account">Compte</option><option value="seller">Vendeur / produit</option><option value="other">Autre</option></select></div>
      <div class="field"><label for="repMsg">Description</label><textarea id="repMsg" name="message" minlength="10" maxlength="2000" required placeholder="Décrivez ce qui s’est passé…"></textarea></div>
      <button class="btn primary" type="submit">Envoyer le signalement</button></div></form>
    ${reports.length ? html`<div class="settings-group mt-10">${reports.map(r => html`<div class="setting"><span class="status ${r.status}">${r.status === 'open' ? 'Ouvert' : 'Traité'}</span><div class="grow"><div class="title">${r.message.slice(0, 80)}</div><div class="sub">${fmtDate(r.created_at)}${r.admin_note ? ' · Réponse : ' + r.admin_note : ''}</div></div></div>`)}</div>` : ''}`);
  const f = box.querySelector('#repForm');
  f.addEventListener('submit', (e) => { e.preventDefault(); busy(f.querySelector('[type=submit]'), async () => {
    clearErrors(f);
    try { const r = await post('/api/account/reports', { ...formData(f), page: location.hash.slice(0, 200) }); toast(r.message); RENDER.help(body); } catch (err) { showErrors(f, err); }
  }); });
};

export { SECTIONS };
