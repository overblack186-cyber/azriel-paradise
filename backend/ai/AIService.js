/**
 * ai/AIService.js
 * ----------------------------------------------------------------------------
 * Orchestrateur central de l'assistant. C'est le SEUL fichier a modifier pour
 * changer de moteur d'IA plus tard (voir "SWAP POINT" ci-dessous). Il :
 *   1. Charge l'historique recent de la conversation depuis la base (memoire).
 *   2. Charge le catalogue produit.
 *   3. Delegue la generation de reponse au provider actif.
 *   4. Persiste le message utilisateur + la reponse en base (avec le produit
 *      dont il est question et la casquette acheteur/vendeur de l'utilisateur,
 *      pour une vraie memoire de contexte).
 *
 * routes/chat.js n'appelle QUE AIService.chat(...) - il ne sait rien du
 * provider utilise en interne.
 *
 * Hierarchie des providers disponibles (ai/providers/) :
 *   AIProvider            interface commune (contrat reply())
 *   ├─ RuleBasedProvider   ACTIF PAR DEFAUT - moteur a regles, 100% local, aucune dependance
 *   ├─ LocalModelProvider  base commune pour un modele de langage local (construction de prompt)
 *   │   └─ OllamaProvider  implementation concrete (Llama 3 / Qwen / Mistral via Ollama)
 *   └─ FutureAPIProvider   base commune pour une future API externe (OpenAI/Claude/Gemini) - NON ACTIVEE
 * ----------------------------------------------------------------------------
 */

const conversationRepo = require('../db/repositories/conversationRepository');
const productRepo = require('../db/repositories/productRepository');
const userRepo = require('../db/repositories/userRepository');

const RuleBasedProvider = require('./providers/RuleBasedProvider');
// const OllamaProvider = require('./providers/OllamaProvider'); // decommenter quand Ollama est installe

// ------------------------------------------------------------------
// SWAP POINT : c'est ICI, et seulement ici, que l'on choisit quel
// "cerveau" utilise l'assistant. Pour passer a un modele local Ollama
// une fois installe, remplacer la ligne ci-dessous par :
//   const activeProvider = new OllamaProvider();
// Pour une future API externe (apres avoir cree une sous-classe de
// FutureAPIProvider et defini sa cle API en variable d'environnement) :
//   const activeProvider = new MonAPIProvider();
// Aucun autre fichier n'a besoin de changer.
// ------------------------------------------------------------------
const activeProvider = new RuleBasedProvider();

async function chat({ conversationId, userMessage, user = null }) {
  conversationRepo.getOrCreateConversation(conversationId, user ? user.id : null);

  const history = conversationRepo.getRecentMessages(conversationId, 12);
  const products = productRepo.getAll();

  conversationRepo.addMessage(conversationId, 'user', userMessage, {
    userRole: user ? user.role : null
  });

  const reply = await activeProvider.reply({ userMessage, history, user, products });

  // Applique les actions "systeme" que le provider peut demander (ex: bascule
  // de role acheteur/vendeur detectee dans la conversation). Les actions
  // destinees au FRONTEND (SET_THEME, RUN_SEARCH...) sont laissees telles
  // quelles dans reply.actions pour que le frontend les execute lui-meme.
  (reply.actions || []).forEach(action => {
    // SECURITE : ne modifie que la "casquette" IA (ai_persona), jamais le role
    // d'autorisation. Ecrire "je suis vendeur" ne donne aucun droit vendeur.
    if (action.type === 'SET_ROLE' && user) {
      userRepo.setPersona(user.id, action.value);
    }
  });

  conversationRepo.addMessage(conversationId, 'assistant', reply.text, {
    intent: reply.intent || null,
    productTitle: reply.productTitle || null,
    userRole: user ? user.role : null
  });

  return {
    text: reply.text,
    intent: reply.intent || null,
    actions: reply.actions || []
  };
}

function getHistory(conversationId, limit = 20) {
  return conversationRepo.getRecentMessages(conversationId, limit);
}

/** Liste les conversations d'un utilisateur connecte, pour lui permettre
 *  de "reprendre une conversation precedente" cote frontend. */
function listConversations(userId, limit = 20) {
  return conversationRepo.listConversationsForUser(userId, limit);
}

module.exports = { chat, getHistory, listConversations };
