/**
 * ai/VisionService.js
 * ----------------------------------------------------------------------------
 * STUB - non implemente volontairement.
 *
 * Ce service est l'endroit prevu pour, plus tard :
 *   - reconnaitre les objets/marques/modeles sur une photo,
 *   - detecter l'etat (rayures, usure...),
 *   - suggerer une estimation de prix a partir de l'etat visuel.
 *
 * Pourquoi ce n'est pas fait aujourd'hui :
 *   Cela necessite un vrai modele de vision (local, ex: modele multimodal via
 *   Ollama comme llava/bakllava, ou une API externe comme Google Vision /
 *   GPT-4 Vision / Claude Vision). Aucune solution 100% locale et gratuite ne
 *   donne aujourd'hui une reconnaissance fiable "faite maison" en JavaScript
 *   pur - le faire quand meme reviendrait a fabriquer de faux resultats.
 *
 * Comment l'activer plus tard (modele local via Ollama, exemple) :
 *   1. `ollama pull llava` (modele multimodal image+texte)
 *   2. Implementer analyzeImage() ci-dessous en envoyant l'image en base64
 *      a l'API Ollama (`/api/generate` avec le champ `images`).
 *   3. Brancher routes/vision.js (a creer) sur ce service.
 *   Aucun autre fichier du projet n'a besoin de changer.
 * ----------------------------------------------------------------------------
 */

class VisionService {
  /**
   * @param {Buffer} imageBuffer
   * @returns {Promise<{ objects: string[], brand: string|null, model: string|null,
   *                      color: string|null, condition: string|null, defects: string[] }>}
   */
  async analyzeImage(imageBuffer) { // eslint-disable-line no-unused-vars
    throw new Error(
      "VisionService.analyzeImage() n'est pas implémenté. " +
      "L'analyse d'image nécessite un modèle de vision (local via Ollama+llava, ou API externe). " +
      "Voir les commentaires de ce fichier pour la marche à suivre."
    );
  }

  isAvailable() {
    return false;
  }
}

module.exports = new VisionService();
