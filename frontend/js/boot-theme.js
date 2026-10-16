/*
 * boot-theme.js — execute dans <head>, avant l'affichage.
 * Applique immediatement les preferences d'affichage memorisees localement
 * (theme, couleur, taille du texte...) pour eviter un "flash" au chargement.
 * Les preferences du compte (base de donnees) sont ensuite reappliquees par
 * js/prefs.js une fois l'utilisateur identifie.
 */
(function () {
  var p = {};
  try { p = JSON.parse(localStorage.getItem('ap_display_prefs') || '{}') || {}; } catch (e) { p = {}; }
  var root = document.documentElement;
  var theme = p.theme || 'dark';
  if (theme === 'system') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-accent', p.accent || 'ocean');
  if (p.textSize && p.textSize !== 'normal') root.setAttribute('data-text', p.textSize);
  if (p.highContrast) root.setAttribute('data-contrast', 'high');
  if (p.reduceMotion === 'on') root.setAttribute('data-motion', 'reduce');
  if (p.reduceMotion === 'off') root.setAttribute('data-motion', 'allow');
  if (p.navLabels === false) root.setAttribute('data-labels', 'off');
})();
