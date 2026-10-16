/**
 * routes/seller.js  (vendeurs APPROUVES uniquement, verifie cote serveur)
 * ----------------------------------------------------------------------------
 * Espace vendeur
 *   GET    /api/seller/dashboard               -> statistiques du vendeur
 *   PATCH  /api/seller/profile                 { shopName?, shopDescription? }
 *   GET    /api/seller/products                -> SES produits
 *   POST   /api/seller/products                -> creer un produit
 *   PATCH  /api/seller/products/:id            -> modifier SON produit
 *   DELETE /api/seller/products/:id            -> retirer SON produit
 *   POST   /api/seller/products/:id/images     (multipart "images", 5 max, 5 Mo chacune)
 *   DELETE /api/seller/products/:id/images/:imageId
 *   GET    /api/seller/orders                  -> commandes contenant SES articles
 * Assistant IA vendeur (existant, desormais reserve aux vendeurs)
 *   POST   /api/seller/generate-listing        { name, brand, category, condition, price }
 *   POST   /api/seller/price-advice            { category, brand }
 *
 * Chaque operation sur un produit verifie que product.seller_id = vendeur
 * connecte. Un vendeur ne peut jamais modifier le produit d'un autre vendeur
 * ni ceux de la plateforme, meme en forgeant la requete.
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const db = require('../db/database');
const productRepo = require('../db/repositories/productRepository');
const userRepo = require('../db/repositories/userRepository');
const orderService = require('../services/orderService');
const images = require('../services/images');
const sellerAssistant = require('../ai/sellerAssistant');
const { notifyFavoriteWatchers } = require('../services/audit');
const { requireSeller } = require('../middleware/auth');
const { v, validate, parseId, PHONE_RE, EMAIL_RE } = require('../lib/validate');
const { asyncHandler, badRequest, notFound, conflict } = require('../lib/http');

router.use(requireSeller);

/** Schema de validation commun (creation : champs requis ; modification : tous optionnels). */
function productSchema(partial) {
  const opt = { optional: partial };
  return {
    title: v.string({ min: 3, max: 120, ...opt }),
    category: v.string({ max: 60, ...opt }),
    subcategory: v.string({ oneOf: ['ordinary', 'phone', 'computer', 'restricted'], optional: true }),
    brand: v.string({ max: 60, optional: true }),
    price: v.int({ min: 100, max: 100000000, ...opt }),
    old_price: v.int({ min: 100, max: 100000000, optional: true }),
    is_promo: v.bool({ optional: true }),
    stock: v.int({ min: 0, max: 100000, ...opt }),
    description: v.string({ max: 4000, optional: true }),
    image_url: v.url({ optional: true }),
    weight: v.number({ min: 0, max: 1000, optional: true }),
    length: v.number({ min: 0, max: 500, optional: true }),
    width: v.number({ min: 0, max: 500, optional: true }),
    height: v.number({ min: 0, max: 500, optional: true }),
    status: v.string({ oneOf: ['active', 'hidden'], optional: true })
  };
}

function checkProductData(data, existing = null) {
  if (data.category !== undefined && !productRepo.categoryExists(data.category)) {
    throw badRequest('Catégorie inconnue.', { category: 'Catégorie inconnue.' });
  }
  const price = data.price ?? (existing && existing.price);
  if (data.old_price !== undefined && data.old_price <= price) {
    throw badRequest('L’ancien prix doit être supérieur au prix actuel.', { old_price: 'Doit être supérieur au prix.' });
  }
}

/** Retourne le produit s'il appartient au vendeur connecte, sinon 404. */
function ownProduct(req) {
  const product = productRepo.getById(parseId(req.params.id));
  if (!product || product.seller_id !== req.user.id || product.status === 'removed') {
    throw notFound('Produit introuvable.');
  }
  // Un produit masque par l'administration ne peut pas etre republie par le vendeur.
  return product;
}

router.get('/dashboard', (req, res) => {
  const id = req.user.id;
  const stats = db.get(
    `SELECT
       (SELECT COUNT(*) FROM products WHERE seller_id = ? AND status = 'active') AS active_products,
       (SELECT COUNT(*) FROM products WHERE seller_id = ? AND status IN ('hidden','blocked')) AS hidden_products,
       (SELECT COUNT(*) FROM products WHERE seller_id = ? AND status = 'active' AND stock = 0) AS out_of_stock,
       (SELECT COUNT(DISTINCT order_id) FROM order_items WHERE seller_id = ?) AS orders,
       (SELECT COALESCE(SUM(i.unit_price * i.quantity), 0) FROM order_items i JOIN orders o ON o.id = i.order_id
          WHERE i.seller_id = ? AND o.payment_status = 'paid' AND o.status != 'cancelled') AS revenue_paid`,
    [id, id, id, id, id]
  );
  res.json({ ok: true, stats, shop: { name: req.user.shop_name, description: req.user.shop_description } });
});

router.patch('/profile', (req, res) => {
  const data = validate(req.body, {
    shopName: v.string({ min: 2, max: 80, optional: true }),
    shopDescription: v.string({ max: 1000, optional: true }),
    shopPhone: v.string({ max: 20, pattern: PHONE_RE, optional: true, label: 'Numéro invalide.' }),
    shopEmail: v.string({ max: 254, pattern: EMAIL_RE, optional: true, lower: true, label: 'Adresse e-mail invalide.' }),
    shopClosed: v.bool({ optional: true }),
    shopPreparationDays: v.int({ min: 0, max: 60, optional: true })
  });
  const map = { shopName: 'shop_name', shopDescription: 'shop_description', shopPhone: 'shop_phone', shopEmail: 'shop_email', shopClosed: 'shop_closed', shopPreparationDays: 'shop_preparation_days' };
  const updates = {};
  for (const [k, col] of Object.entries(map)) {
    if (data[k] !== undefined) updates[col] = k === 'shopClosed' ? (data[k] ? 1 : 0) : data[k];
    else if (req.body && req.body[k] === '' && k !== 'shopName') updates[col] = '';
  }
  const user = userRepo.updateProfile(req.user.id, updates);
  res.json({ ok: true, user: userRepo.toPublic(user) });
});

router.get('/products', (req, res) => {
  res.json({ ok: true, products: productRepo.listBySeller(req.user.id) });
});

router.post('/products', (req, res) => {
  const data = validate(req.body, productSchema(false));
  checkProductData(data);
  try {
    const product = productRepo.create({ ...data, vendor: req.user.shop_name || req.user.username }, req.user.id);
    res.status(201).json({ ok: true, product });
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw conflict('Un produit porte déjà ce titre. Choisissez un titre plus précis.');
    throw e;
  }
});

router.patch('/products/:id', (req, res) => {
  const product = ownProduct(req);
  const data = validate(req.body, productSchema(true));
  checkProductData(data, product);
  if (product.status === 'blocked' && data.status) {
    throw conflict('Ce produit a été bloqué par l’administration et ne peut pas être republié.');
  }
  try {
    const updated = productRepo.update(product.id, data);
    notifyFavoriteWatchers(product, updated);
    res.json({ ok: true, product: updated });
  } catch (e) {
    if (String(e.code).startsWith('SQLITE_CONSTRAINT')) throw conflict('Un produit porte déjà ce titre.');
    throw e;
  }
});

router.delete('/products/:id', (req, res) => {
  const product = ownProduct(req);
  // Retrait logique : l'historique des commandes reste coherent.
  productRepo.setStatus(product.id, 'removed');
  db.run('DELETE FROM cart_items WHERE product_id = ?', [product.id]);
  res.json({ ok: true });
});

router.post('/products/:id/images', images.uploadMiddleware, asyncHandler(async (req, res) => {
  const product = ownProduct(req);
  const files = req.files || [];
  if (!files.length) throw badRequest('Aucune image reçue (champ "images").');
  if (productRepo.countImages(product.id) + files.length > images.MAX_IMAGES_PER_PRODUCT) {
    throw badRequest(`${images.MAX_IMAGES_PER_PRODUCT} images maximum par produit.`);
  }
  for (const f of files) {
    const saved = await images.saveProductImage(f.buffer);
    productRepo.addImage(product.id, saved.url, saved.fileName);
  }
  res.status(201).json({ ok: true, product: productRepo.getById(product.id) });
}));

router.delete('/products/:id/images/:imageId', (req, res) => {
  const product = ownProduct(req);
  const image = productRepo.getImage(product.id, parseId(req.params.imageId));
  if (!image) throw notFound('Image introuvable.');
  productRepo.removeImage(product.id, image.id);
  if (image.file_name) images.deleteFile(image.file_name);
  res.json({ ok: true, product: productRepo.getById(product.id) });
});

router.post('/logo', images.uploadMiddleware, asyncHandler(async (req, res) => {
  const file = (req.files || [])[0];
  if (!file) throw badRequest('Aucune image reçue (champ "images").');
  const saved = await images.saveSquareImage(file.buffer, 400);
  const old = req.user.shop_logo_url;
  const user = userRepo.updateProfile(req.user.id, { shop_logo_url: saved.url });
  if (old) images.deleteFile(old.split('/').pop());
  res.json({ ok: true, user: userRepo.toPublic(user) });
}));

router.delete('/logo', (req, res) => {
  const old = req.user.shop_logo_url;
  const user = userRepo.updateProfile(req.user.id, { shop_logo_url: '' });
  if (old) images.deleteFile(old.split('/').pop());
  res.json({ ok: true, user: userRepo.toPublic(user) });
});

router.get('/orders', (req, res) => {
  res.json({ ok: true, orders: orderService.listForSeller(req.user.id) });
});

// ------------------------ Assistant IA vendeur (existant) ------------------------

router.post('/generate-listing', (req, res) => {
  const { name, brand, category, condition, price } = req.body || {};
  if (!name) return res.status(400).json({ ok: false, error: 'Le nom du produit est requis.' });
  const listing = sellerAssistant.generateFullListing({ name, brand, category, condition, price });
  res.json({ ok: true, listing });
});

router.post('/price-advice', (req, res) => {
  const { category, brand } = req.body || {};
  if (!category) return res.status(400).json({ ok: false, error: 'category est requis.' });
  res.json({ ok: true, advice: sellerAssistant.suggestPrice({ category, brand }) });
});

module.exports = router;
