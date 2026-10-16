/**
 * app.js
 * ----------------------------------------------------------------------------
 * Construction de l'application Express (sans demarrer l'ecoute reseau), afin
 * que les tests puissent la lancer sur un port libre avec une base temporaire.
 * Le demarrage se fait dans server.js.
 * ----------------------------------------------------------------------------
 */

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const productRepo = require('./db/repositories/productRepository');
const sessionRepo = require('./db/repositories/sessionRepository');
const { loadSession, requireAuth, requireSeller } = require('./middleware/auth');
const { securityHeaders, originCheck, corsOptions } = require('./middleware/protection');
const { errorHandler } = require('./lib/http');
const { UPLOAD_DIR } = require('./services/images');
const shop = require('./routes/shop');
const payments = require('./routes/payments');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : process.env.TRUST_PROXY);

  // Initialise le catalogue si la base est vide (ne touche jamais une base existante).
  productRepo.seedIfEmpty();
  sessionRepo.purgeExpired();

  app.use(securityHeaders);
  app.use('/api', cors(corsOptions()));

  // Journal technique minimal : methode, chemin, statut, duree. Jamais de corps
  // de requete, de cookie ni de parametres (mots de passe, jetons).
  if (process.env.LOG_REQUESTS !== 'false' && process.env.NODE_ENV !== 'test') {
    app.use('/api', (req, res, next) => {
      const t = Date.now();
      res.on('finish', () => console.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - t}ms`));
      next();
    });
  }

  // Webhook Wave : corps BRUT (la signature porte sur les octets exacts).
  app.post('/api/payments/wave/webhook', express.raw({ type: '*/*', limit: '200kb' }), payments.webhookHandler);

  app.use(express.json({ limit: '100kb' }));
  app.use(loadSession);
  app.use('/api', originCheck);

  // Comptes, boutique, administration
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/account', require('./routes/account'));
  app.use('/api/favorites', shop.favorites);
  app.use('/api/cart', shop.cart);
  app.use('/api/orders', shop.orders);
  app.use('/api/payments', payments.router);
  app.use('/api/seller', require('./routes/seller'));
  app.use('/api/admin', require('./routes/admin'));

  // Routes existantes (catalogue, recherche, IA, memoire)
  app.use('/api/products', require('./routes/products'));
  app.use('/api/search', require('./routes/search'));
  app.use('/api/memory', require('./routes/memory'));
  app.use('/api/recommendations', require('./routes/recommendations'));
  app.use('/api/chat', require('./routes/chat'));
  app.use('/api/lia', require('./routes/lia'));
  // Traitement d'images (couteux en CPU) : reserve aux vendeurs.
  app.use('/api/image', requireSeller, require('./routes/image'));
  app.use('/api/vision', requireAuth, require('./routes/vision'));

  // Informations publiques pour la page Aide / Parametres (aucun secret).
  app.get('/api/info', (req, res) => {
    res.json({
      ok: true,
      version: require('./package.json').version,
      supportWhatsapp: process.env.WHATSAPP_NUMBER || null,
      supportEmail: process.env.SUPPORT_EMAIL || null,
      features: {
        emailReset: !!process.env.SMTP_HOST,
        waveApi: !!process.env.WAVE_API_KEY,
        twoFactor: false,
        pushNotifications: false,
        emailNotifications: false,
        savedPaymentMethods: false
      },
      languages: ['fr'],
      currencies: ['XOF'],
      country: 'CI'
    });
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'azriel-paradise-backend', time: new Date().toISOString() });
  });

  app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Route API inconnue.', code: 'NOT_FOUND' }));

  // Images televersees
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', index: false, dotfiles: 'deny' }));

  // Frontend
  const frontendDir = path.resolve(process.env.FRONTEND_DIR || path.join(__dirname, '..', 'frontend'));
  if (fs.existsSync(frontendDir)) {
    app.use(express.static(frontendDir, { index: 'index.html', dotfiles: 'deny' }));
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
