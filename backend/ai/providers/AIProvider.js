/**
 * ai/providers/AIProvider.js
 * ----------------------------------------------------------------------------
 * CONTRAT (interface) que doit respecter tout "fournisseur" d'intelligence
 * conversationnelle : le moteur a regles actuel (RuleBasedProvider) ou, plus
 * tard, un modele local via Ollama (OllamaProvider) ou une API externe.
 *
 * Pourquoi une interface plutot que d'appeler directement RuleBasedProvider
 * partout dans le code :
 *   Le reste de l'application (routes/chat.js, ai/AIService.js) ne connait
 *   QUE cette forme : reply(context) -> { text, intent }. Il ne sait pas si
 *   la reponse vient de regles ou d'un vrai modele de langage. Pour changer
 *   de moteur, il suffit de changer une seule ligne dans ai/AIService.js
 *   (voir le commentaire "SWAP POINT" dans ce fichier).
 *
 * Pour ajouter un nouveau provider plus tard :
 *   1. Creer ai/providers/MonProvider.js qui etend cette classe.
 *   2. Implementer reply(context).
 *   3. Le brancher dans ai/AIService.js.
 * ----------------------------------------------------------------------------
 */

class AIProvider {
  /**
   * @param {object} context
   * @param {string} context.userMessage - le message brut envoye par l'utilisateur
   * @param {Array<{role:'user'|'assistant', content:string}>} context.history - historique recent (memoire de conversation)
   * @param {object|null} context.user - utilisateur connecte (ou null si invite)
   * @param {Array<object>} context.products - catalogue produit disponible
   * @returns {Promise<{text: string, intent: string|null, actions?: Array<object>}>}
   *   - text: la reponse a afficher
   *   - intent: nom de l'intention detectee (pour les logs/analytics), ou null
   *   - actions: optionnel, liste de commandes que le frontend doit executer
   *              (ex: { type: 'SET_THEME', value: 'dark' }) - voir ai/AIService.js
   */
  async reply(context) { // eslint-disable-line no-unused-vars
    throw new Error('AIProvider.reply() doit être implémenté par la sous-classe.');
  }
}

module.exports = AIProvider;
