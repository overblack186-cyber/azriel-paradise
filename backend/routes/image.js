/**
 * routes/image.js
 * ----------------------------------------------------------------------------
 * POST /api/image/resize   (multipart: image, format)     -> image redimensionnee
 * POST /api/image/adjust   (multipart: image, brightness, saturation)
 * GET  /api/image/formats  -> liste des formats disponibles
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const multer = require('multer');
const router = express.Router();
const ImageService = require('../ai/ImageService');

const upload = multer({ limits: { fileSize: 15 * 1024 * 1024 } }); // 15 Mo max

router.get('/formats', (req, res) => {
  res.json({ formats: ImageService.listAvailableFormats() });
});

router.post('/resize', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Aucune image envoyée.' });
    const { format = 'instagram_square' } = req.body;
    const buffer = await ImageService.resizeToFormat(req.file.buffer, format);
    res.set('Content-Type', 'image/jpeg');
    res.send(buffer);
  } catch (err) {
    console.error('[POST /api/image/resize]', err);
    res.status(400).json({ error: err.message });
  }
});

router.post('/adjust', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Aucune image envoyée.' });
    const brightness = req.body.brightness ? parseFloat(req.body.brightness) : 1;
    const saturation = req.body.saturation ? parseFloat(req.body.saturation) : 1;
    const buffer = await ImageService.adjustImage(req.file.buffer, { brightness, saturation });
    res.set('Content-Type', 'image/jpeg');
    res.send(buffer);
  } catch (err) {
    console.error('[POST /api/image/adjust]', err);
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
