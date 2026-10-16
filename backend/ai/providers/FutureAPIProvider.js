/**
 * ai/providers/FutureAPIProvider.js
 * ----------------------------------------------------------------------------
 * Classe abstraite preparant une future connexion a une API d'IA EXTERNE
 * (OpenAI, Anthropic/Claude, Google Gemini...) si vous decidez un jour de
 * quitter le 100% local.
 *
 * ⚠️ IMPORTANT - CE FICHIER NE FAIT AUCUN APPEL RESEAU :
 *   Conformement a votre demande ("aucune API externe pour le moment"), cette
 *   classe ne contacte AUCUN service. Elle definit uniquement le contrat que
 *   devra respecter une future sous-classe concrete, et rappelle les
 *   precautions de securite indispensables avant de l'activer.
 *
 * Pour activer un jour une vraie API externe :
 *   1. Creer ai/providers/OpenAIProvider.js (ou ClaudeProvider.js, etc.) qui
 *      etend cette classe et implemente callRemoteAPI(prompt).
 *   2. NE JAMAIS mettre la cle API dans le code ni dans un fichier commite :
 *      la lire depuis une variable d'environnement (process.env.OPENAI_API_KEY)
 *      definie sur le SERVEUR uniquement (fichier .env non commite).
 *   3. Le frontend ne doit JAMAIS appeler l'API externe directement : il doit
 *      toujours passer par ce backend, qui seul connait la cle. C'est
 *      exactement l'architecture deja en place (routes/chat.js -> AIService
 *      -> provider), donc aucun autre fichier n'a besoin de changer.
 *   4. Brancher la nouvelle classe dans ai/AIService.js (SWAP POINT).
 * ----------------------------------------------------------------------------
 */

const AIProvider = require('./AIProvider');

class FutureAPIProvider extends AIProvider {
  constructor({ apiKeyEnvVar } = {}) {
    super();
    this.apiKeyEnvVar = apiKeyEnvVar || null;
  }

  /** Verifie qu'une cle API est bien configuree cote serveur avant tout appel. */
  ensureConfigured() {
    if (!this.apiKeyEnvVar || !process.env[this.apiKeyEnvVar]) {
      throw new Error(
        `FutureAPIProvider : aucune clé API configurée (variable d'environnement ` +
        `"${this.apiKeyEnvVar || 'NON_DEFINIE'}" absente). Ce provider ne doit être ` +
        `activé qu'après avoir défini cette clé sur le serveur, jamais dans le code.`
      );
    }
  }

  /**
   * Doit etre implemente par la sous-classe concrete : appelle le vrai
   * service externe (fetch/axios vers son API) et retourne le texte genere.
   * @param {string} prompt
   * @returns {Promise<string>}
   */
  async callRemoteAPI(prompt) { // eslint-disable-line no-unused-vars
    throw new Error('FutureAPIProvider.callRemoteAPI() doit être implémenté par la sous-classe.');
  }

  async reply(context) {
    this.ensureConfigured();
    // Reutilise la meme construction de prompt que les modeles locaux :
    // le format d'entree (system prompt + catalogue + historique) est le
    // meme, seul le "transport" vers le modele change.
    const LocalModelProvider = require('./LocalModelProvider');
    const prompt = LocalModelProvider.prototype.buildPrompt.call(this, context);
    const text = await this.callRemoteAPI(prompt);
    return { text, intent: 'remote_api_generation' };
  }
}

module.exports = FutureAPIProvider;
