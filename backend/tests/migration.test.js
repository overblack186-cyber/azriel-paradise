/**
 * Migration d'une base creee par l'ANCIEN backend (schema d'origine avec
 * phone_key obligatoire, favoris par titre) : aucune donnee ne doit etre perdue.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');

test('base de l’ancien backend : comptes, preferences et favoris conserves', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'azriel-mig-'));
  const file = path.join(dir, 'ancienne.sqlite');

  // 1. Base "ancienne" : schema d'origine + donnees.
  const old = new Database(file);
  old.pragma('foreign_keys = ON');
  old.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
  old.exec(`
    INSERT INTO users (id, phone_key, name, email, role) VALUES
      (1, '2250101010101', 'Ancien Un', 'un@test.ci', 'seller'),
      (2, '2250202020202', 'Ancien Deux', 'UN@test.ci', 'both'),
      (3, '2250303030303', 'Ancien Trois', NULL, 'buyer');
    INSERT INTO user_preferences (user_id, theme) VALUES (1, 'light'), (2, 'dark');
    INSERT INTO products (title, category, price) VALUES ('B30 – Vendor', 'sneakers', 7990);
    INSERT INTO favorites (user_id, product_title) VALUES (1, 'B30 – Vendor');
    INSERT INTO search_history (user_id, query) VALUES (3, 'iphone');
  `);
  old.close();

  // 2. Ouverture par le nouveau code (applique les migrations).
  process.env.DB_PATH = file;
  const db = require('../db/database');

  const users = db.all('SELECT id, phone_key, name, email, role, ai_persona, status FROM users ORDER BY id');
  assert.equal(users.length, 3);
  assert.deepEqual(users.map(u => u.name), ['Ancien Un', 'Ancien Deux', 'Ancien Trois']);
  assert.equal(users[0].email, 'un@test.ci');
  assert.equal(users[1].email, null); // doublon d'e-mail : conserve sur le plus ancien
  // L'ancien "role" etait une casquette IA : il devient ai_persona, sans droits.
  assert.deepEqual(users.map(u => u.role), ['buyer', 'buyer', 'buyer']);
  assert.deepEqual(users.map(u => u.ai_persona), ['seller', 'both', 'buyer']);
  assert.equal(db.get('SELECT theme FROM user_preferences WHERE user_id = 1').theme, 'light');
  const fav = db.get('SELECT * FROM favorites WHERE user_id = 1');
  assert.equal(fav.product_id, db.get("SELECT id FROM products WHERE title = 'B30 – Vendor'").id);
  assert.equal(db.get('SELECT COUNT(*) AS n FROM search_history').n, 1);
  // Completion du produit avec les donnees de l'ancienne page
  const p = db.get("SELECT image_url, weight, stock FROM products WHERE title = 'B30 – Vendor'");
  assert.match(p.image_url, /B30/);
  assert.equal(p.weight, 1);
  assert.equal(p.stock, 10);
  assert.deepEqual(db.raw.pragma('foreign_key_check'), []);
  db.close();
});
