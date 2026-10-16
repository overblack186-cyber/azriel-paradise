/**
 * routes/chat.js
 * ----------------------------------------------------------------------------
 * POST /api/chat                        -> envoyer un message, recevoir la reponse de l'IA
 * GET  /api/chat/conversations       (connecte)  -> lister les conversations d'un utilisateur (reprendre une conversation)
 * GET  /api/chat/:convId                 -> recuperer l'historique d'une conversation
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();
const AIService = require('../ai/AIService');
const db = require('../db/database');

/** Une conversation rattachee a un compte n'est lisible que par ce compte. */
function canAccess(conversationId, req) {
  const conv = db.get('SELECT user_id FROM conversations WHERE id = ?', [conversationId]);
  if (!conv || !conv.user_id) return true;
  return !!req.user && req.user.id === conv.user_id;
}

router.post('/', async (req, res) => {
  try {
    const { conversationId, message } = req.body;
    if (!conversationId || !message) {
      return res.status(400).json({ error: 'conversationId et message sont requis.' });
    }
    if (typeof message !== 'string' || message.length > 2000 || !/^[A-Za-z0-9_-]{8,64}$/.test(String(conversationId))) {
      return res.status(400).json({ error: 'Message ou identifiant de conversation invalide.' });
    }
    // L'IA recoit la "casquette" acheteur/vendeur, jamais le role d'autorisation.
    const user = req.user ? { ...req.user, role: req.user.ai_persona } : null;
    if (!canAccess(conversationId, req)) return res.status(404).json({ error: 'Conversation introuvable.' });
    const result = await AIService.chat({ conversationId, userMessage: message, user });
    res.json(result);
  } catch (err) {
    console.error('[POST /api/chat]', err);
    res.status(500).json({ error: "Erreur interne de l'assistant." });
  }
});

// ⚠️ Doit rester AVANT la route /:convId (sinon Express interprete
// "conversations" comme une valeur de :convId et cette route n'est jamais atteinte).
router.get('/conversations', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Connexion requise.' });
  const conversations = AIService.listConversations(req.user.id, 20);
  res.json({ conversations });
});

router.get('/:convId', (req, res) => {
  try {
    if (!canAccess(req.params.convId, req)) return res.status(404).json({ error: 'Conversation introuvable.' });
    const history = AIService.getHistory(req.params.convId, 50);
    res.json({ history });
  } catch (err) {
    console.error('[GET /api/chat/:convId]', err);
    res.status(500).json({ error: 'Erreur interne.' });
  }
});

module.exports = router;
