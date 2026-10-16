/**
 * ai/providers/OllamaProvider.js
 * ----------------------------------------------------------------------------
 * ⚠️ DÉPLACÉ : l'implémentation Ollama vit maintenant dans son propre dossier
 * dédié, comme demandé, pour que tout le code lié à Ollama (et le futur
 * remplacement par Qwen/Mistral/DeepSeek) reste regroupé au même endroit :
 *
 *   ai/providers/ollama/OllamaProvider.js   <- classe AIProvider concrète
 *   ai/providers/ollama/OllamaService.js    <- client HTTP bas niveau
 *   ai/providers/ollama/config.js           <- configuration (URL, modèle...)
 *
 * Ce fichier ne fait que ré-exporter la nouvelle implémentation, pour ne
 * casser aucun import existant qui pointerait encore vers cet ancien chemin.
 * ----------------------------------------------------------------------------
 */
module.exports = require('./ollama/OllamaProvider');
