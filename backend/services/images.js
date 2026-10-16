/**
 * services/images.js
 * ----------------------------------------------------------------------------
 * Televersement des images produits.
 *   - 5 Mo maximum par fichier, 5 fichiers par envoi, 8 images par produit ;
 *   - le contenu est DECODE par sharp : un fichier qui n'est pas une vraie
 *     image (meme renomme en .jpg) est refuse ;
 *   - l'image est re-encodee en WebP (max 1200 px) : les metadonnees (EXIF,
 *     position GPS...) sont supprimees et aucun contenu actif ne peut passer ;
 *   - nom de fichier aleatoire, jamais celui fourni par le navigateur.
 * Fichiers servis sous /uploads/products/<nom>.webp
 * ----------------------------------------------------------------------------
 */

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const { badRequest } = require('../lib/http');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
const PRODUCT_DIR = path.join(UPLOAD_DIR, 'products');
const MAX_IMAGES_PER_PRODUCT = 8;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

fs.mkdirSync(PRODUCT_DIR, { recursive: true });

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_TYPES.includes(file.mimetype)) return cb(badRequest('Formats acceptés : JPEG, PNG, WebP.'));
    cb(null, true);
  }
}).array('images', 5);

async function saveProductImage(buffer) {
  let out;
  try {
    out = await sharp(buffer, { limitInputPixels: 40e6 })
      .rotate()
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw badRequest('Fichier image illisible ou corrompu.');
  }
  const fileName = `${crypto.randomBytes(16).toString('hex')}.webp`;
  fs.writeFileSync(path.join(PRODUCT_DIR, fileName), out);
  return { fileName, url: `/uploads/products/${fileName}` };
}

/** Image carree (photo de profil, logo de boutique), recadree au centre. */
async function saveSquareImage(buffer, size = 400) {
  let out;
  try {
    out = await sharp(buffer, { limitInputPixels: 40e6 }).rotate()
      .resize({ width: size, height: size, fit: 'cover' }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw badRequest('Fichier image illisible ou corrompu.');
  }
  const fileName = `${crypto.randomBytes(16).toString('hex')}.webp`;
  fs.writeFileSync(path.join(PRODUCT_DIR, fileName), out);
  return { fileName, url: `/uploads/products/${fileName}` };
}

function deleteFile(fileName) {
  if (!/^[a-f0-9]{32}\.webp$/.test(fileName)) return; // jamais de chemin arbitraire
  fs.rm(path.join(PRODUCT_DIR, fileName), { force: true }, () => {});
}

module.exports = { UPLOAD_DIR, uploadMiddleware, saveProductImage, saveSquareImage, deleteFile, MAX_IMAGES_PER_PRODUCT };
