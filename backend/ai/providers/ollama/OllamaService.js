/**
 * ai/providers/ollama/OllamaService.js
 * ----------------------------------------------------------------------------
 * Client HTTP bas niveau vers l'API locale d'Ollama (http://localhost:11434).
 * Ne connaît RIEN du catalogue Asriel Paradise, de l'historique de
 * conversation en base, ni du contrat AIProvider — uniquement comment parler
 * à Ollama. C'est OllamaProvider.js (dans ce même dossier) qui fait le lien
 * avec le reste de l'application.
 *
 * Séparer les deux (service HTTP bas niveau vs provider haut niveau) permet
 * de réutiliser OllamaService ailleurs si besoin (ex: un futur outil admin
 * "tester la connexion Ollama") sans dépendre du contrat AIProvider.
 *
 * Utilise l'endpoint /api/chat d'Ollama (messages structurés avec rôles
 * system/user/assistant), plus adapté à une conversation avec mémoire que
 * /api/generate (prompt texte brut).
 * ----------------------------------------------------------------------------
 */

const config = require('./config');

class OllamaService {
  constructor({ baseUrl, model, timeoutMs } = {}) {
    this.baseUrl = baseUrl || config.OLLAMA_URL;
    this.model = model || config.OLLAMA_MODEL;
    this.timeoutMs = timeoutMs || config.OLLAMA_TIMEOUT_MS;
  }

  /**
   * Envoie une conversation complète (liste de messages { role, content })
   * à Ollama et retourne le texte généré par le modèle.
   * @param {Array<{role: 'system'|'user'|'assistant', content: string}>} messages
   * @returns {Promise<string>}
   */
  async chat(messages) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let response;
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, messages, stream: false }),
        signal: controller.signal
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error(
          `Ollama n'a pas répondu dans le délai imparti (${this.timeoutMs / 1000}s). ` +
          `Le modèle "${this.model}" est peut-être en train de se charger en mémoire ` +
          `(le premier appel après un redémarrage d'Ollama peut être lent) — réessayez.`
        );
      }
      throw new Error(
        `Impossible de contacter Ollama sur ${this.baseUrl}. Vérifiez qu'Ollama est ` +
        `lancé (\`ollama serve\`, ou déjà actif en arrière-plan) et que le modèle est ` +
        `installé (\`ollama pull ${this.model}\`). Erreur d'origine : ${err.message}`
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Ollama a répondu avec le statut HTTP ${response.status} : ${body || '(pas de détail)'}`);
    }

    const data = await response.json();
    if (!data.message || typeof data.message.content !== 'string') {
      throw new Error("Réponse Ollama inattendue : le champ 'message.content' est absent.");
    }
    return data.message.content.trim();
  }

  /**
   * Vérifie qu'Ollama est joignable et que le modèle configuré est bien
   * installé localement (via /api/tags, qui liste les modèles disponibles).
   * @returns {Promise<{ok: boolean, reachable: boolean, modelAvailable?: boolean, models?: string[], reason?: string}>}
   */
  async healthCheck() {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) {
        return { ok: false, reachable: true, reason: `Ollama a répondu avec le statut ${res.status}` };
      }
      const data = await res.json();
      const models = (data.models || []).map(m => m.name);
      // Un modele peut etre liste comme "llama3.1:8b" ou juste "llama3.1" selon le tag :
      // on considere une correspondance exacte OU un prefixe avant les ":" comme valide.
      const modelAvailable = models.some(m => m === this.model || m.split(':')[0] === this.model.split(':')[0]);
      return { ok: modelAvailable, reachable: true, modelAvailable, models };
    } catch (err) {
      return { ok: false, reachable: false, reason: err.message };
    }
  }
}

module.exports = OllamaService;
