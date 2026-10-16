/**
 * routes/vision.js
 * ----------------------------------------------------------------------------
 * POST /api/vision/analyze  (multipart: image)
 *
 * Retourne volontairement 501 Not Implemented : voir ai/VisionService.js pour
 * la marche a suivre pour activer une vraie analyse d'image plus tard (modele
 * local via Ollama, ou API externe). Cette route existe deja et est prete a
 * l'emploi cote frontend, pour eviter d'avoir a modifier l'interface le jour
 * ou l'analyse sera activee.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const multer = require('multer');
const router = express.Router();
const VisionService = require('../ai/VisionService');

const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 } });

router.post('/analyze', upload.single('image'), async (req, res) => {
  if (!VisionService.isAvailable()) {
    return res.status(501).json({
      error: "L'analyse d'image n'est pas encore disponible.",
      reason: "Aucun modèle de vision n'est connecté (voir ai/VisionService.js pour l'activer via Ollama ou une API externe).",
      implemented: false
    });
  }
  try {
    const result = await VisionService.analyzeImage(req.file.buffer);
    res.json({ result, implemented: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
