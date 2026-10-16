/**
 * db/repositories/sessionRepository.js
 * ----------------------------------------------------------------------------
 * Sessions de connexion et jetons de reinitialisation de mot de passe.
 * Seule l'empreinte SHA-256 des jetons est stockee.
 * ----------------------------------------------------------------------------
 */

const db = require('../database');
const { randomToken, sha256 } = require('../../lib/security');

const SESSION_DAYS = Number(process.env.SESSION_DAYS) || 30;

function create(userId, { ip = null, userAgent = null } = {}) {
  const token = randomToken(32);
  db.run(
    `INSERT INTO sessions (token_hash, user_id, ip, user_agent, expires_at)
     VALUES (?, ?, ?, ?, datetime('now', ?))`,
    [sha256(token), userId, ip, userAgent ? String(userAgent).slice(0, 300) : null, `+${SESSION_DAYS} days`]
  );
  return { token, maxAgeSeconds: SESSION_DAYS * 86400 };
}

/** Retourne la session valide (non expiree) correspondant au jeton, ou undefined. */
function findValid(token) {
  if (!token) return undefined;
  return db.get(
    "SELECT * FROM sessions WHERE token_hash = ? AND expires_at > datetime('now')",
    [sha256(token)]
  );
}

/** Met a jour "derniere activite" au plus une fois toutes les 5 minutes. */
function touch(sessionId) {
  db.run(
    "UPDATE sessions SET last_seen_at = datetime('now') WHERE id = ? AND last_seen_at < datetime('now', '-5 minutes')",
    [sessionId]
  );
}

function destroyByToken(token) {
  if (token) db.run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);
}

function destroy(userId, sessionId) {
  return db.run('DELETE FROM sessions WHERE id = ? AND user_id = ?', [sessionId, userId]).changes;
}

function destroyAllForUser(userId, exceptSessionId = 0) {
  return db.run('DELETE FROM sessions WHERE user_id = ? AND id != ?', [userId, exceptSessionId]).changes;
}

function listForUser(userId) {
  return db.all(
    `SELECT id, ip, user_agent, created_at, last_seen_at, expires_at
     FROM sessions WHERE user_id = ? AND expires_at > datetime('now') ORDER BY last_seen_at DESC`,
    [userId]
  );
}

function purgeExpired() {
  db.run("DELETE FROM sessions WHERE expires_at <= datetime('now')");
  db.run("DELETE FROM password_resets WHERE expires_at <= datetime('now', '-7 days')");
}

// --------------------------------------------------------------------------
// Reinitialisation du mot de passe
// --------------------------------------------------------------------------

function createPasswordReset(userId, { createdBy = null, minutes = 60 } = {}) {
  // Un seul lien actif a la fois par compte.
  db.run('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL', [userId]);
  const token = randomToken(32);
  db.run(
    `INSERT INTO password_resets (user_id, token_hash, created_by, expires_at)
     VALUES (?, ?, ?, datetime('now', ?))`,
    [userId, sha256(token), createdBy, `+${minutes} minutes`]
  );
  return token;
}

/** Consomme le jeton (usage unique). Retourne l'user_id ou null. */
function consumePasswordReset(token) {
  const row = db.get(
    "SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > datetime('now')",
    [sha256(token)]
  );
  if (!row) return null;
  db.run("UPDATE password_resets SET used_at = datetime('now') WHERE id = ?", [row.id]);
  return row.user_id;
}

module.exports = {
  create, findValid, touch, destroyByToken, destroy, destroyAllForUser, listForUser, purgeExpired,
  createPasswordReset, consumePasswordReset
};
