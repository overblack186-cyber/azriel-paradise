/**
 * ai/providers/LocalModelProvider.js
 * ----------------------------------------------------------------------------
 * Classe abstraite intermediaire entre AIProvider (le contrat general) et une
 * implementation concrete de modele LOCAL (Ollama + Llama 3, Qwen, Mistral...).
 *
 * Pourquoi une classe a part plutot que de faire heriter OllamaProvider
 * directement de AIProvider :
 *   Tous les modeles locaux (quel que soit le moteur qui les fait tourner :
 *   Ollama aujourd'hui, llama.cpp ou vLLM demain) ont besoin de la MEME
 *   chose : transformer { userMessage, history, user, products } en un
 *   prompt texte coherent (avec system prompt, historique, contexte
 *   produit). Cette classe fait ce travail UNE SEULE FOIS ; chaque
 *   implementation concrete n'a plus qu'a l'envoyer a son moteur et a
 *   parser la reponse.
 *
 * Pour ajouter un nouveau moteur local (ex: llama.cpp via un serveur HTTP
 * local, ou vLLM) :
 *   1. Creer ai/providers/MonMoteurProvider.js qui etend LocalModelProvider.
 *   2. Implementer uniquement generate(prompt) -> Promise<string>.
 *   3. Le brancher dans ai/AIService.js (une seule ligne a changer).
 *   Vous n'avez PAS besoin de reecrire la logique de construction du prompt.
 * ----------------------------------------------------------------------------
 */

const AIProvider = require('./AIProvider');

class LocalModelProvider extends AIProvider {
  /**
   * Construit un prompt texte structure a partir du contexte de conversation.
   * Format volontairement simple et generique (compatible avec la plupart
   * des modeles instruct via Ollama : llama3, qwen2, mistral...).
   */
  buildPrompt({ userMessage, history = [], user = null, products = [] }) {
    const roleLabel = user && user.role === 'seller' ? 'vendeur' : 'acheteur';
    const userLabel = user && user.name ? `${user.name} (${roleLabel} connecté)` : `visiteur (${roleLabel} non connecté)`;

    const systemPrompt =
      `Tu es l'assistant officiel d'Asriel Paradise, une plateforme de vente ` +
      `de produits (téléphones, ordinateurs, montres, sneakers...) en Côte ` +
      `d'Ivoire. Réponds en français, de façon utile, concise et chaleureuse. ` +
      `Si la question porte sur un produit du catalogue, utilise les ` +
      `informations fournies ci-dessous plutôt que d'inventer des ` +
      `caractéristiques. Utilisateur actuel : ${userLabel}.`;

    const catalogSummary = products
      .slice(0, 30)
      .map(p => `- ${p.title} : ${p.price.toLocaleString('fr-FR')} FCFA (${p.category})`)
      .join('\n');

    const historyText = history
      .map(m => `${m.role === 'user' ? 'Utilisateur' : 'Assistant'}: ${m.content}`)
      .join('\n');

    return [
      `### Instructions systeme\n${systemPrompt}`,
      `### Catalogue disponible\n${catalogSummary}`,
      historyText ? `### Historique recent\n${historyText}` : null,
      `### Nouveau message\nUtilisateur: ${userMessage}\nAssistant:`
    ].filter(Boolean).join('\n\n');
  }

  /**
   * Doit etre implemente par la sous-classe concrete : envoie le prompt au
   * moteur local et retourne le texte genere (chaine simple).
   * @param {string} prompt
   * @returns {Promise<string>}
   */
  async generate(prompt) { // eslint-disable-line no-unused-vars
    throw new Error('LocalModelProvider.generate() doit être implémenté par la sous-classe (ex: OllamaProvider).');
  }

  async reply(context) {
    const prompt = this.buildPrompt(context);
    const text = await this.generate(prompt);
    return { text, intent: 'local_model_generation' };
  }
}

module.exports = LocalModelProvider;
