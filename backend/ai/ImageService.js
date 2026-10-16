/**
 * ai/ImageService.js
 * ----------------------------------------------------------------------------
 * Traitements d'image REELS et FONCTIONNELS, sans intelligence artificielle :
 * recadrage, redimensionnement aux formats reseaux sociaux, reglages
 * luminosite/contraste/saturation. Utilise la bibliotheque `sharp` (traitement
 * d'image mecanique, pas de reconnaissance ni de generation).
 *
 * Ce qui N'EST PAS ici (necessiterait une vraie IA, voir VisionService) :
 *   - suppression d'arriere-plan automatique (necessite un modele de
 *     segmentation entraine),
 *   - amelioration/upscaling "intelligent" (necessite un modele de super-
 *     resolution),
 *   - generation de fonds/visuels marketing (necessite une IA generative).
 * ----------------------------------------------------------------------------
 */

const sharp = require('sharp');

// Formats reseaux sociaux courants (largeur x hauteur en pixels)
const SOCIAL_FORMATS = {
  instagram_square: { width: 1080, height: 1080 },
  instagram_story: { width: 1080, height: 1920 },
  instagram_portrait: { width: 1080, height: 1350 },
  facebook_post: { width: 1200, height: 630 },
  facebook_cover: { width: 820, height: 312 },
  tiktok_story: { width: 1080, height: 1920 },
  product_thumbnail: { width: 600, height: 600 }
};

/**
 * Redimensionne/recadre une image a un format reseau social donne.
 * Le produit est centre et l'image recadree en "cover" (remplit tout le
 * cadre, sans deformation, en rognant l'exces).
 */
async function resizeToFormat(imageBuffer, formatName) {
  const format = SOCIAL_FORMATS[formatName];
  if (!format) throw new Error(`Format inconnu: ${formatName}. Formats disponibles: ${Object.keys(SOCIAL_FORMATS).join(', ')}`);
  return sharp(imageBuffer)
    .resize(format.width, format.height, { fit: 'cover', position: 'centre' })
    .toBuffer();
}

/**
 * Ajuste luminosite / contraste / saturation.
 * @param {object} opts - { brightness: 1.0 par defaut, saturation: 1.0 par defaut }
 *   brightness/saturation : multiplicateurs (1 = inchange, 1.2 = +20%, 0.8 = -20%)
 */
async function adjustImage(imageBuffer, { brightness = 1, saturation = 1 } = {}) {
  return sharp(imageBuffer)
    .modulate({ brightness, saturation })
    .toBuffer();
}

/** Recadrage manuel (rectangle precis, en pixels) */
async function crop(imageBuffer, { left, top, width, height }) {
  return sharp(imageBuffer).extract({ left, top, width, height }).toBuffer();
}

/** Cree une miniature carree (utilisee pour les fiches produit) */
async function createThumbnail(imageBuffer, size = 400) {
  return sharp(imageBuffer).resize(size, size, { fit: 'cover' }).toBuffer();
}

function listAvailableFormats() {
  return Object.keys(SOCIAL_FORMATS);
}

module.exports = { resizeToFormat, adjustImage, crop, createThumbnail, listAvailableFormats, SOCIAL_FORMATS };
