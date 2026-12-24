// Outils d'interface : echappement HTML, notifications (toasts), boites de
// dialogue, formulaires, formatage des prix et des dates.
import { icon } from './icons.js';
import { state } from './store.js';

// ------------------------------------------------------------ Echappement
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);

/**
 * Gabarit HTML : toutes les valeurs interpolees sont echappees (protection
 * contre l'injection de script), sauf celles passees par raw() ou html``.
 */
export function html(strings, ...values) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < values.length) out += render(values[i]);
  });
  return new Raw(out);
}
function render(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
}
export const ic = (name, cls) => raw(icon(name, cls));

/**
 * URL d'image sécurisée :
 * - Autorise les chemins relatifs locaux sûrs (/img/..., img/..., /uploads/..., uploads/...)
 * - Autorise les URL absolues http: et https:
 * - Bloque strictement les protocoles dangereux (javascript:, data:, vbscript:, file:, etc.)
 * - Bloque les traversées de répertoire (..) et les URL protocol-relative (//)
 */
export function safeImg(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//') || trimmed.includes('\\') || trimmed.includes('..')) return '';

  // Chemins d'actifs locaux autoris?s
  if (/^(\/)?(img|uploads)\/[a-zA-Z0-9_\-\.\/]+$/.test(trimmed)) {
    return trimmed;
  }

  // URLs absolues http(s)
  try {
    const u = new URL(trimmed);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}

/**
 * Rend une image produit optimisee (AVIF/WebP + srcset) quand l'URL pointe vers
 * un asset produit local connu /img/products/<name>.jpg (ou URL absolue du m?me
 * asset). Les fichiers -480/-800 .avif/.webp/.jpg sont g?n?r?s ? c?t? des JPG
 * originaux (originaux conserv?s). Fallback <img> original sinon.
 * Ne remplace aucune image par une autre.
 */
export function productImage(url, { alt = '', loading = 'lazy', sizes = '(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 25vw', eager = false, width = 800, height = 800, className = '' } = {}) {
  const rawSrc = safeImg(url);
  if (!rawSrc) return '';
  // Normalise les URLs absolues du catalogue Netlify vers le chemin local ?quivalent
  // (m?me image, m?me nom) pour pouvoir servir les variantes locales.
  const src = rawSrc.replace(/^https?:\/\/azriel-paradise\.netlify\.app(?=\/img\/products\/)/i, '');
  const load = eager ? 'eager' : loading;
  const fetch = eager ? ' fetchpriority="high"' : (loading === 'lazy' ? ' fetchpriority="low"' : '');
  const cls = className ? ` class="${esc(className)}"` : '';
  const m = src.match(/^(.*\/img\/products\/)([^\/?#]+)\.jpg(?:[?#].*)?$/i);
  if (m) {
    const base = m[1] + m[2];
    const jpg = src;
    const avif = `${base}-480.avif 480w, ${base}-800.avif 800w`;
    const webp = `${base}-480.webp 480w, ${base}-800.webp 800w`;
    const jpgSet = `${base}-480.jpg 480w, ${jpg} 800w`;
    return `<picture><source type="image/avif" srcset="${avif}" sizes="${esc(sizes)}"><source type="image/webp" srcset="${webp}" sizes="${esc(sizes)}"><img src="${esc(jpg)}" srcset="${esc(jpgSet)}" sizes="${esc(sizes)}" alt="${esc(alt)}" loading="${load}" decoding="async"${fetch} width="${width}" height="${height}"${cls}></picture>`;
  }
  return `<img src="${esc(src)}" alt="${esc(alt)}" loading="${load}" decoding="async"${fetch} width="${width}" height="${height}"${cls}>`;
}

// ------------------------------------------------------------- Formatage
export const fcfa = (n) => `${Number(n || 0).toLocaleString('fr-FR')} FCFA`;

export function fmtDate(sqlDate, { time = true } = {}) {
  if (!sqlDate) return '';
  const d = new Date(String(sqlDate).replace(' ', 'T') + (String(sqlDate).includes('Z') || String(sqlDate).includes('+') ? '' : 'Z'));
  if (Number.isNaN(d.getTime())) return String(sqlDate);
  const p = state.prefs || {};
  const opts = { timeZone: p.timezone || 'Africa/Abidjan' };
  if (p.dateFormat === 'long') { opts.dateStyle = 'full'; if (time) opts.timeStyle = 'short'; }
  else { opts.dateStyle = 'short'; if (time) opts.timeStyle = 'short'; }
  try { return new Intl.DateTimeFormat('fr-FR', opts).format(d); } catch { return d.toLocaleString('fr-FR'); }
}

export const initials = (u) => {
  const s = (u && (u.firstName || u.name || u.username)) || '?';
  const l = (u && u.lastName) || '';
  return (s[0] + (l[0] || s[1] || '')).toUpperCase();
};

export function avatarHtml(u, cls = '') {
  const src = u && safeImg(u.avatarUrl);
  return html`<span class="avatar ${cls}">${src ? html`<img src="${src}" alt="" loading="lazy" decoding="async" width="92" height="92">` : initials(u)}</span>`;
}

// ---------------------------------------------------------------- Toasts
export function toast(message, type = 'success', ms = 3800) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = String(html`${ic(type === 'error' ? 'info' : 'check')}<span class="msg">${message}</span><button class="remove-x" type="button" aria-label="Fermer la notification">${ic('x')}</button>`);
  const close = () => el.remove();
  el.querySelector('button').addEventListener('click', close);
  box.appendChild(el);
  setTimeout(close, ms);
}

export const toastError = (err) => toast(err && err.message ? err.message : 'Une erreur est survenue.', 'error', 6000);

// --------------------------------------------------------------- Modales
let lastFocus = null;

/** Ouvre une boite de dialogue. Retourne { el, close }. La croix, Echap et le fond la ferment. */
export function openModal(content, { label = 'Fenêtre', onClose } = {}) {
  lastFocus = document.activeElement;
  const root = document.getElementById('modalRoot');
  const wrap = document.createElement('div');
  wrap.className = 'modal';
  wrap.innerHTML = String(html`<div class="modal-box" role="dialog" aria-modal="true" aria-label="${label}">${content}</div>`);
  root.appendChild(wrap);
  document.body.style.overflow = 'hidden';
  const close = () => {
    wrap.remove();
    if (!root.children.length) document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (onClose) onClose();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  const first = wrap.querySelector('input, select, textarea, button:not([data-close])') || wrap.querySelector('button');
  if (first) setTimeout(() => first.focus(), 30);
  return { el: wrap, close };
}

/** Confirmation explicite. Avec `typeToConfirm`, l'utilisateur doit saisir le texte exact. */
export function confirmDialog({ title, message, confirmLabel = 'Confirmer', danger = false, typeToConfirm = null, withReason = false, reasonLabel = 'Motif' }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal(html`
      <h2>${title}</h2>
      <p class="muted">${message}</p>
      <form class="stack" novalidate>
        ${withReason ? html`<div class="field"><label for="cfReason">${reasonLabel}</label><textarea id="cfReason" maxlength="300" required></textarea></div>` : ''}
        ${typeToConfirm ? html`<div class="field"><label for="cfType">Saisissez <strong>${typeToConfirm}</strong> pour confirmer</label><input id="cfType" autocomplete="off"></div>` : ''}
        <div class="modal-actions">
          <button type="button" class="btn" data-close>Annuler</button>
          <button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${confirmLabel}</button>
        </div>
      </form>`, { label: title, onClose: () => { if (!done) resolve(null); } });
    m.el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const reason = withReason ? m.el.querySelector('#cfReason').value.trim() : '';
      const typed = typeToConfirm ? m.el.querySelector('#cfType').value.trim() : '';
      if (withReason && !reason) { m.el.querySelector('#cfReason').focus(); return; }
      if (typeToConfirm && typed.toLowerCase() !== typeToConfirm.toLowerCase()) { m.el.querySelector('#cfType').focus(); return; }
      done = true;
      m.close();
      resolve({ reason, typed });
    });
  });
}

// ----------------------------------------------------------- Formulaires
/** Lit les champs nommes d'un formulaire (cases a cocher -> booleen). */
export function formData(form) {
  const out = {};
  form.querySelectorAll('[name]').forEach(el => {
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = el.value;
  });
  return out;
}

export function clearErrors(form) {
  form.querySelectorAll('.field.invalid').forEach(f => f.classList.remove('invalid'));
  form.querySelectorAll('.field .error, .form-error').forEach(e => e.remove());
}

/** Affiche les erreurs renvoyees par le serveur a cote des champs concernes. */
export function showErrors(form, err) {
  clearErrors(form);
  const fields = err && err.fields;
  let placed = false;
  if (fields) {
    for (const [name, msg] of Object.entries(fields)) {
      const input = form.querySelector(`[name="${name}"]`);
      const field = input && input.closest('.field');
      if (field) {
        field.classList.add('invalid');
        field.insertAdjacentHTML('beforeend', String(html`<span class="error">${msg}</span>`));
        placed = true;
      }
    }
  }
  if (!placed || !fields) {
    form.insertAdjacentHTML('afterbegin', String(html`<div class="form-error" role="alert">${err.message}</div>`));
  }
  const firstBad = form.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea');
  if (firstBad) firstBad.focus();
}

/** Bouton en etat "chargement" pendant une operation asynchrone. */
export async function busy(btn, fn) {
  if (!btn) return fn();
  btn.classList.add('loading');
  btn.setAttribute('aria-busy', 'true');
  try { return await fn(); } finally {
    btn.classList.remove('loading');
    btn.removeAttribute('aria-busy');
  }
}

export function setTitle(t) { document.title = t ? `${t} – Azriel Paradise` : 'Azriel Paradise – Fournisseurs'; }

export const backButton = (fallback = '#/') => html`<button class="icon-btn back-btn" type="button" data-back="${fallback}" aria-label="Retour">${ic('back')}</button>`;

export function pageHead(title, fallback) {
  return html`<div class="page-head">${fallback !== null ? backButton(fallback) : ''}<h1>${title}</h1></div>`;
}

export function emptyState({ iconName = 'info', title, text, action = '' }) {
  return html`<div class="empty-state"><div class="big-icon">${ic(iconName)}</div><h2>${title}</h2><p>${text}</p>${action}</div>`;
}

export function passwordField({ name, label, autocomplete = 'current-password', id = name, minlength }) {
  return html`<div class="field"><label for="${id}">${label}</label>
    <div class="password-wrap"><input id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" required ${minlength ? raw(`minlength="${minlength}"`) : ''}>
    <button class="icon-btn" type="button" data-toggle-pw aria-label="Afficher le mot de passe" aria-pressed="false">${ic('eye')}</button></div></div>`;
}

// Afficher / masquer un mot de passe (delegation globale)
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-toggle-pw]');
    if (!b) return;
    const input = b.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
    b.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    b.innerHTML = icon(show ? 'eyeOff' : 'eye');
  });
}
