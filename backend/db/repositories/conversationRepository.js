/**
 * db/repositories/conversationRepository.js
 * ----------------------------------------------------------------------------
 * Persiste les conversations et messages de l'assistant IA en base de donnees
 * (et non dans le navigateur), comme demande : la memoire de contexte survit
 * au rechargement de la page et peut, plus tard, servir a analyser les
 * questions les plus frequentes ou a re-entrainer un modele local.
 * ----------------------------------------------------------------------------
 */

const db = require('../database');

function getOrCreateConversation(conversationId, userId = null) {
  let conv = db.get('SELECT * FROM conversations WHERE id = ?', [conversationId]);
  if (!conv) {
    db.run('INSERT INTO conversations (id, user_id) VALUES (?, ?)', [conversationId, userId]);
    conv = db.get('SELECT * FROM conversations WHERE id = ?', [conversationId]);
  } else if (userId && !conv.user_id) {
    // Un invite s'est connecte en cours de route : on rattache la conversation a son compte
    db.run('UPDATE conversations SET user_id = ? WHERE id = ?', [userId, conversationId]);
    conv = db.get('SELECT * FROM conversations WHERE id = ?', [conversationId]);
  }
  return conv;
}

/** Donne un titre court a la conversation a partir de son premier message utilisateur (si pas deja fait) */
function setTitleIfMissing(conversationId, firstUserMessage) {
  const conv = db.get('SELECT title FROM conversations WHERE id = ?', [conversationId]);
  if (conv && !conv.title) {
    const title = firstUserMessage.length > 60 ? firstUserMessage.slice(0, 57) + '…' : firstUserMessage;
    db.run('UPDATE conversations SET title = ? WHERE id = ?', [title, conversationId]);
  }
}

function addMessage(conversationId, role, content, { intent = null, productTitle = null, userRole = null } = {}) {
  db.run(
    'INSERT INTO messages (conversation_id, role, content, intent, product_title, user_role) VALUES (?, ?, ?, ?, ?, ?)',
    [conversationId, role, content, intent, productTitle, userRole]
  );
  db.run("UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?", [conversationId]);
  if (role === 'user') setTitleIfMissing(conversationId, content);
}

/** Retourne les N derniers messages, du plus ancien au plus recent (ordre chronologique) */
function getRecentMessages(conversationId, limit = 12) {
  const rows = db.all(
    `SELECT role, content, intent,
            product_title AS productTitle,
            user_role AS userRole,
            created_at AS createdAt
     FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT ?`,
    [conversationId, limit]
  );
  return rows.reverse();
}

/** Liste les conversations d'un utilisateur connecte, les plus recentes d'abord
 *  (permet au frontend d'afficher "Reprendre une conversation precedente") */
function listConversationsForUser(userId, limit = 20) {
  return db.all(
    `SELECT id, title, started_at, last_message_at,
            (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = conversations.id) AS message_count
     FROM conversations WHERE user_id = ? ORDER BY last_message_at DESC LIMIT ?`,
    [userId, limit]
  );
}

module.exports = { getOrCreateConversation, addMessage, getRecentMessages, listConversationsForUser };
