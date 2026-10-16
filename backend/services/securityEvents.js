/**
 * services/securityEvents.js
 * ----------------------------------------------------------------------------
 * Historique des connexions et alertes de securite.
 *   - chaque tentative de connexion sur un compte existant est tracee
 *     (reussie ou non, IP, navigateur) : visible par l'utilisateur dans
 *     Parametres > Securite ;
 *   - une alerte (notification interne) est creee lors d'une connexion depuis
 *     un nouvel appareil, d'un changement de mot de passe ou d'e-mail, d'un
 *     verrouillage. Les alertes de securite ne sont pas desactivables.
 * Les identifiants saisis et les mots de passe ne sont jamais enregistres.
 * ----------------------------------------------------------------------------
 */

const db = require('../db/database');
const { notify } = require('./audit');

const KEEP_EVENTS = 50;

function recordLogin(req, userId, success, reason = null) {
  db.run(
    'INSERT INTO login_events (user_id, success, reason, ip, user_agent) VALUES (?, ?, ?, ?, ?)',
    [userId, success ? 1 : 0, reason, req.ip || null, String(req.get('user-agent') || '').slice(0, 300) || null]
  );
  db.run(
    `DELETE FROM login_events WHERE user_id = ? AND id NOT IN (
       SELECT id FROM login_events WHERE user_id = ? ORDER BY id DESC LIMIT ?)`,
    [userId, userId, KEEP_EVENTS]
  );
}

function alert(userId, title, body = null) {
  notify(userId, { type: 'security', title, body, link: '#/settings/security' });
}

/** Trace la connexion et previent si le navigateur n'a jamais ete vu sur ce compte. */
function onSuccessfulLogin(req, userId) {
  const ua = String(req.get('user-agent') || '').slice(0, 300) || null;
  const seen = db.get(
    'SELECT 1 FROM login_events WHERE user_id = ? AND success = 1 AND user_agent IS ? LIMIT 1',
    [userId, ua]
  );
  const firstEver = !db.get('SELECT 1 FROM login_events WHERE user_id = ? AND success = 1 LIMIT 1', [userId]);
  recordLogin(req, userId, true);
  if (!seen && !firstEver) {
    alert(userId, 'Nouvelle connexion à votre compte', `Appareil : ${ua || 'inconnu'}. Si ce n’était pas vous, changez votre mot de passe et déconnectez les autres appareils.`);
  }
}

function history(userId, limit = 20) {
  return db.all(
    'SELECT id, success, reason, ip, user_agent, created_at FROM login_events WHERE user_id = ? ORDER BY id DESC LIMIT ?',
    [userId, limit]
  );
}

module.exports = { recordLogin, alert, onSuccessfulLogin, history };
