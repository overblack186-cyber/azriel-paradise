/**
 * ai/providers/ollama/OllamaProvider.js
 * ----------------------------------------------------------------------------
 * Implémentation concrète de AIProvider qui délègue la génération de réponse
 * à un vrai modèle de langage local via Ollama (OllamaService).
 *
 * Rôle de cette classe : transformer le contexte générique de l'application
 * ({ userMessage, history, user, products }) en messages structurés
 * (system/user/assistant) que comprend l'API Ollama, puis reformater la
 * réponse selon le contrat AIProvider ({ text, intent }).
 *
 * C'est la SEULE classe de ce dossier qui connaît à la fois Ollama ET le
 * reste de l'application (catalogue, utilisateur). OllamaService, lui,
 * ignore tout d'Asriel Paradise.
 * ----------------------------------------------------------------------------
 */

const AIProvider = require('../AIProvider');
const OllamaService = require('./OllamaService');
const config = require('./config');

class OllamaProvider extends AIProvider {
  constructor(options = {}) {
    super();
    this.service = new OllamaService(options);
  }

  /** Message système : identité de Lia + contexte utilisateur + catalogue.
   *  Envoyé une fois par requête (Ollama ne mémorise rien entre les appels
   *  HTTP ; c'est nous qui renvoyons l'historique à chaque fois). */
  buildSystemPrompt({ user = null, products = [] }) {
    const roleLabel = user && user.role === 'seller' ? 'vendeur' : 'acheteur';
    const userLabel = user && user.name
      ? `${user.name} (${roleLabel} connecté)`
      : `un visiteur non connecté`;

    const catalogSummary = products
      .slice(0, 30)
      .map(p => `- ${p.title} : ${p.price.toLocaleString('fr-FR')} FCFA (catégorie : ${p.category})`)
      .join('\n');

    return [
      `Tu es Lia, l'assistante IA d'Asriel Paradise, une plateforme de vente de `,
      `produits (téléphones, ordinateurs, montres, sneakers...) basée en Côte `,
      `d'Ivoire. Tu discutes avec ${userLabel}.\n\n`,
      `Réponds toujours en français, de façon naturelle, chaleureuse et concise `,
      `(quelques phrases suffisent pour la plupart des réponses). Tu peux `,
      `discuter librement de n'importe quel sujet (culture générale, conseils, `,
      `questions techniques...) comme le ferait un assistant généraliste. `,
      `Quand la question porte sur un produit du catalogue, base-toi sur les `,
      `informations ci-dessous plutôt que d'inventer des caractéristiques ou `,
      `des prix ; si un produit demandé n'y figure pas, dis-le simplement.\n\n`,
      `Catalogue actuellement disponible :\n${catalogSummary}`
    ].join('');
  }

  /**
   * @param {object} context - voir AIProvider.reply() pour la forme exacte
   * @returns {Promise<{text: string, intent: string}>}
   */
  async reply({ userMessage, history = [], user = null, products = [] }) {
    const historyWindow = history.slice(-config.OLLAMA_HISTORY_LENGTH);
    const messages = [
      { role: 'system', content: this.buildSystemPrompt({ user, products }) },
      ...historyWindow.map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content
      })),
      { role: 'user', content: userMessage }
    ];

    const text = await this.service.chat(messages);
    return { text, intent: 'ollama_generation' };
  }

  /** Expose la verification de sante d'Ollama (utilisee par routes/lia.js) */
  async healthCheck() {
    return this.service.healthCheck();
  }
}

module.exports = OllamaProvider;
