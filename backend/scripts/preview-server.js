/**
 * scripts/preview-server.js  (DEVELOPPEMENT UNIQUEMENT)
 * ----------------------------------------------------------------------------
 * Lance le site sur le port 3002 avec une base SQLite TEMPORAIRE, separee de
 * la vraie base (db/asriel.sqlite), et y cree trois comptes de test
 * (acheteur, vendeur approuve, administrateur). Sert aux essais manuels dans
 * le navigateur. Les identifiants de test sont ecrits dans
 * scripts/preview-accounts.json (fichier ignore par git).
 * Ne jamais utiliser en production.
 * ----------------------------------------------------------------------------
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const dir = path.join(os.tmpdir(), 'azriel-preview');
fs.mkdirSync(dir, { recursive: true });
process.env.DB_PATH = path.join(dir, 'preview.sqlite');
process.env.UPLOAD_DIR = path.join(dir, 'uploads');
process.env.PORT = '3002';
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
process.env.PORT = '3002';
process.env.DB_PATH = path.join(dir, 'preview.sqlite');
process.env.UPLOAD_DIR = path.join(dir, 'uploads');

const accountsFile = path.join(__dirname, 'preview-accounts.json');

async function seed() {
  const userRepo = require('../db/repositories/userRepository');
  const { hashPassword } = require('../lib/security');
  let accounts = {};
  try { accounts = JSON.parse(fs.readFileSync(accountsFile, 'utf8')); } catch { /* premier lancement */ }
  const defs = [
    ['buyer', 'test_acheteur', 'acheteur@preview.test'],
    ['seller', 'test_vendeur', 'vendeur@preview.test'],
    ['admin', 'test_admin', 'admin@preview.test']
  ];
  for (const [role, username, email] of defs) {
    if (!accounts[role]) accounts[role] = { username, email, password: 'preview-' + crypto.randomBytes(6).toString('hex') };
    if (!userRepo.findByIdentifier(username)) {
      const u = userRepo.create({ username, email, passwordHash: await hashPassword(accounts[role].password), role: role === 'admin' ? 'admin' : 'buyer' });
      if (role === 'seller') {
        userRepo.setSellerStatus(u.id, 'approved', { shopName: 'Boutique Test' });
        userRepo.setAuthorizationRole(u.id, 'seller');
      }
    }
  }
  fs.writeFileSync(accountsFile, JSON.stringify(accounts, null, 2));
}

seed().then(() => {
  require('../server');
  console.log('[preview] Base temporaire :', process.env.DB_PATH);
});
