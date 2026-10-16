// Preferences d'affichage.
// - Toujours appliquees immediatement et memorisees dans ce navigateur
//   (ce qui fonctionne aussi pour un visiteur non connecte).
// - Pour un utilisateur connecte, enregistrees aussi dans son compte (base de
//   donnees) : elles le suivent sur tous ses appareils et apres reconnexion.
import { put, post } from './api.js';
import { state, emit } from './store.js';

const LOCAL_KEY = 'ap_display_prefs';
export const DISPLAY_KEYS = ['theme', 'accent', 'textSize', 'highContrast', 'reduceMotion', 'navLabels', 'dateFormat', 'timezone'];
export const DEFAULTS = {
  theme: 'dark', accent: 'ocean', textSize: 'normal', highContrast: false, reduceMotion: 'system',
  navLabels: true, dateFormat: 'short', timezone: 'Africa/Abidjan'
};

export function localPrefs() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}) }; } catch { return { ...DEFAULTS }; }
}
function saveLocal(p) {
  const subset = {};
  DISPLAY_KEYS.forEach(k => { if (p[k] !== undefined) subset[k] = p[k]; });
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(subset)); } catch { /* stockage indisponible */ }
}

const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

export function applyPrefs(p) {
  const root = document.documentElement;
  const theme = p.theme === 'system' ? (media && media.matches ? 'light' : 'dark') : (p.theme || 'dark');
  root.dataset.theme = theme;
  root.dataset.accent = p.accent || 'ocean';
  if (p.textSize && p.textSize !== 'normal') root.dataset.text = p.textSize; else delete root.dataset.text;
  if (p.highContrast) root.dataset.contrast = 'high'; else delete root.dataset.contrast;
  if (p.reduceMotion === 'on') root.dataset.motion = 'reduce';
  else if (p.reduceMotion === 'off') root.dataset.motion = 'allow';
  else delete root.dataset.motion;
  if (p.navLabels === false) root.dataset.labels = 'off'; else delete root.dataset.labels;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#eef2f9' : '#1e3a8a';
}

if (media && media.addEventListener) {
  media.addEventListener('change', () => { if ((state.prefs || localPrefs()).theme === 'system') applyPrefs(state.prefs || localPrefs()); });
}

/** Preferences effectives : celles du compte si connecte, sinon locales. */
export function currentPrefs() {
  return state.user && state.prefs ? { ...DEFAULTS, ...state.prefs } : localPrefs();
}

export function initPrefs() {
  const p = currentPrefs();
  if (!state.user) state.prefs = p;
  applyPrefs(p);
  saveLocal(p);
}

/**
 * Modifie une ou plusieurs preferences. Retourne les preferences enregistrees.
 * Si le serveur refuse, l'erreur est propagee et l'affichage revient a l'etat precedent.
 */
export async function savePrefs(patch) {
  const before = currentPrefs();
  const next = { ...before, ...patch };
  applyPrefs(next);
  if (!state.user) {
    state.prefs = next;
    saveLocal(next);
    emit();
    return next;
  }
  try {
    const r = await put('/api/account/preferences', patch);
    state.prefs = r.preferences;
    saveLocal(r.preferences);
    applyPrefs(r.preferences);
    emit();
    return r.preferences;
  } catch (e) {
    applyPrefs(before);
    throw e;
  }
}

export async function resetDisplayPrefs() {
  if (!state.user) {
    const next = { ...localPrefs(), ...DEFAULTS };
    state.prefs = next;
    saveLocal(next);
    applyPrefs(next);
    emit();
    return next;
  }
  const r = await post('/api/account/preferences/reset-display');
  state.prefs = r.preferences;
  saveLocal(r.preferences);
  applyPrefs(r.preferences);
  emit();
  return r.preferences;
}
