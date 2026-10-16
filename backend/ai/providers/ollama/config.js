/**
 * ai/providers/ollama/config.js
 * ----------------------------------------------------------------------------
 * Configuration centralisée pour Ollama. Tout le module ollama/ lit sa
 * configuration ICI, et nulle part ailleurs.
 *
 * Pour changer de modèle plus tard (Llama 3.1 -> Qwen2, Mistral, DeepSeek-R1,
 * ou n'importe quel autre modèle supporté par Ollama) :
 *   1. Télécharger le modèle : `ollama pull <nom-du-modele>`
 *   2. Changer OLLAMA_MODEL dans le fichier .env
 *   3. Redémarrer le serveur.
 * AUCUN CODE n'a besoin d'être modifié — le nom du modèle est un simple
 * paramètre envoyé à l'API Ollama, qui sait déjà servir n'importe quel
 * modèle installé localement.
 * ----------------------------------------------------------------------------
 */

module.exports = {
  // Adresse de l'API HTTP locale d'Ollama (inchangée par défaut)
  OLLAMA_URL: process.env.OLLAMA_URL || 'http://localhost:11434',

  // Modèle actif. Doit correspondre exactement au nom affiché par `ollama list`.
  OLLAMA_MODEL: process.env.OLLAMA_MODEL || 'llama3.1:8b',

  // Délai maximal d'attente d'une réponse (ms). Les modèles locaux peuvent
  // être lents selon le matériel (CPU vs GPU, taille du modèle, longueur du
  // contexte) — 60s par défaut pour laisser le temps au modèle de répondre
  // sans bloquer indéfiniment la requête HTTP si Ollama est réellement bloqué.
  OLLAMA_TIMEOUT_MS: parseInt(process.env.OLLAMA_TIMEOUT_MS, 10) || 60000,

  // Nombre de messages d'historique (user+assistant) envoyés comme contexte
  // à chaque requête. Plus c'est haut, plus la conversation est cohérente,
  // mais plus chaque requête est lente/coûteuse en mémoire pour le modèle.
  OLLAMA_HISTORY_LENGTH: parseInt(process.env.OLLAMA_HISTORY_LENGTH, 10) || 20
};
