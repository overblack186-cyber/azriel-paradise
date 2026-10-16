/**
 * server.js
 * ----------------------------------------------------------------------------
 * Point d'entree du backend Azriel Paradise.
 * Demarrage : npm install && npm start   (voir README.md a la racine du projet)
 * ----------------------------------------------------------------------------
 */

require('dotenv').config();
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`Azriel Paradise démarré sur http://localhost:${PORT}`);
  console.log(`Santé de l'API : http://localhost:${PORT}/api/health`);
  if (!process.env.WAVE_API_KEY) console.log('Paiement : mode Wave manuel (WAVE_API_KEY non défini).');
});

function shutdown() {
  server.close(() => {
    require('./db/database').close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
