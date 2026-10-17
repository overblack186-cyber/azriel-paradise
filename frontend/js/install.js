// Installation d'Azriel Paradise comme une application (telephone, tablette, ordinateur).
// - Android / Chrome / Edge : le navigateur propose l'installation (evenement
//   "beforeinstallprompt") ; notre bouton « Installer l'application » l'ouvre.
// - iPhone / iPad (Safari) : pas d'installation automatique ; on explique la
//   manipulation « Partager → Sur l'écran d'accueil ».
// Une fois installee, l'application s'ouvre en plein ecran avec le logo AP.
import { html, toast, openModal } from './ui.js';
import { icon } from './icons.js';
import { OFFLINE } from './offline.js';

let deferred = null;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function initInstall() {
  if (OFFLINE) return;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    showBanner();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    document.getElementById('installBanner')?.remove();
    toast('Azriel Paradise est installée sur votre appareil.');
  });
  if (isIos() && !standalone()) setTimeout(showBanner, 4000);
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-install]')) { e.preventDefault(); install(); }
  });
}

/** Ligne de menu « Installer l'application » (vide si deja installee). */
export function installButtonHtml() {
  if (OFFLINE || standalone()) return '';
  return `<button class="list-row" type="button" data-install>${icon('download')}<span class="grow title">Installer l’application</span></button>`;
}

async function install() {
  if (deferred) {
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === 'accepted') deferred = null;
    document.getElementById('installBanner')?.remove();
    return;
  }
  const ios = isIos();
  openModal(html`<h2>Installer Azriel Paradise</h2>
    ${ios ? html`<ol class="install-steps">
        <li>Touchez le bouton <strong>Partager</strong> (carré avec une flèche) en bas de Safari.</li>
        <li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li>
        <li>Touchez <strong>Ajouter</strong> : l’icône AP apparaît sur votre écran.</li></ol>`
      : html`<ol class="install-steps">
        <li>Ouvrez le menu du navigateur (⋮ en haut à droite, ou l’icône d’installation dans la barre d’adresse).</li>
        <li>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
        <li>Confirmez : l’icône AP apparaît sur votre téléphone ou votre ordinateur.</li></ol>`}
    <div class="modal-actions"><button type="button" class="btn primary" data-close>Compris</button></div>`, { label: 'Installer l’application' });
}

function showBanner() {
  if (standalone() || document.getElementById('installBanner')) return;
  try { if (localStorage.getItem('ap_install_dismissed')) return; } catch { /* ignore */ }
  const b = document.createElement('div');
  b.id = 'installBanner';
  b.className = 'install-banner';
  b.setAttribute('role', 'region');
  b.setAttribute('aria-label', 'Installer l’application');
  b.innerHTML = `<span class="install-logo" aria-hidden="true">AP</span>
    <span class="grow"><strong>Azriel Paradise</strong><span class="small muted">Installez l’application sur votre appareil</span></span>
    <button class="btn primary sm" type="button" data-install>Installer</button>
    <button class="remove-x" type="button" aria-label="Plus tard">${icon('x')}</button>`;
  b.querySelector('.remove-x').addEventListener('click', () => {
    b.remove();
    try { localStorage.setItem('ap_install_dismissed', '1'); } catch { /* ignore */ }
  });
  document.body.appendChild(b);
}
