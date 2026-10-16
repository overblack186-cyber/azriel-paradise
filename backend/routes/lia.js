/**
 * routes/lia.js
 * ----------------------------------------------------------------------------
 *   POST /api/lia/chat    { conversationId, message } -> { text }
 *   GET  /api/lia/status  -> { ok, reachable, modelAvailable, models }
 *
 * Discussion avec Lia via un vrai modèle de langage local (Ollama). Contrairement
 * à /api/chat (moteur à règles, voir routes/chat.js), cette route ne contient
 * AUCUNE réponse codée en dur : chaque message est traité par le modèle
 * configuré dans ai/providers/ollama/config.js.
 *
 * La mémoire de conversation (historique persisté en base) est réutilisée
 * telle quelle depuis db/repositories/conversationRepository.js — déjà
 * construite et testée pour /api/chat — afin que le contexte de la
 * conversation soit conservé entre les messages ET entre les sessions
 * (rechargement de page), pas seulement en mémoire le temps d'une requête.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const conversationRepo = require('../db/repositories/conversationRepository');
const productRepo = require('../db/repositories/productRepository');
const db = require('../db/database');
const OllamaProvider = require('../ai/providers/ollama/OllamaProvider');

// Une seule instance reutilisee pour toutes les requetes (pas d'etat interne
// autre que la config de connexion, donc partageable sans risque).
const ollamaProvider = new OllamaProvider();

router.post('/chat', async (req, res) => {
  const { conversationId, message } = req.body;
  if (!conversationId || !message || !message.trim()) {
    return res.status(400).json({ error: 'conversationId et message sont requis.' });
  }

  try {
    const user = req.user ? { ...req.user, role: req.user.ai_persona } : null;
    const conv = db.get('SELECT user_id FROM conversations WHERE id = ?', [conversationId]);
    if (conv && conv.user_id && (!req.user || req.user.id !== conv.user_id)) {
      return res.status(404).json({ error: 'Conversation introuvable.' });
    }
    conversationRepo.getOrCreateConversation(conversationId, user ? user.id : null);

    const history = conversationRepo.getRecentMessages(conversationId, 20);
    const products = productRepo.getAll();

    conversationRepo.addMessage(conversationId, 'user', message, {
      userRole: user ? user.role : null
    });

    const reply = await ollamaProvider.reply({ userMessage: message, history, user, products });

    conversationRepo.addMessage(conversationId, 'assistant', reply.text, {
      intent: reply.intent,
      userRole: user ? user.role : null
    });

    res.json({ text: reply.text });
  } catch (err) {
    // Erreur reseau/Ollama indisponible : on le dit clairement au frontend
    // plutot que de renvoyer une fausse reponse generee localement.
    console.error('[POST /api/lia/chat]', err.message);
    res.status(503).json({
      error: "L'assistant Lia (Ollama) est indisponible pour le moment.",
      ollamaUnreachable: true
    });
  }
});

/** Permet au frontend (ou a un outil de diagnostic) de savoir si Ollama est
 *  joignable et si le modele configure est bien installe, sans envoyer de message. */
router.get('/status', async (req, res) => {
  const status = await ollamaProvider.healthCheck();
  res.json(status);
});

module.exports = router;
