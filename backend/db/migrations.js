/**
 * db/migrations.js
 * ----------------------------------------------------------------------------
 * Migrations versionnees. Chaque migration :
 *   - s'execute UNE seule fois (tracee dans schema_migrations) ;
 *   - s'execute dans une transaction : en cas d'erreur, rien n'est applique ;
 *   - ne supprime aucune donnee existante.
 *
 * Pour ajouter une evolution du schema : ajouter un objet a la FIN du
 * tableau MIGRATIONS (ne jamais modifier une migration deja deployee).
 * ----------------------------------------------------------------------------
 */

const { CATEGORIES, PRODUCTS } = require('./catalogSeed');

const MIGRATIONS = [
  {
    id: 1,
    name: 'comptes_authentifies',
    // Reconstruction de la table users : l'ancienne table imposait un
    // telephone (phone_key NOT NULL) et n'avait ni mot de passe ni statut.
    // SQLite ne sait pas retirer une contrainte NOT NULL : on cree la nouvelle
    // table, on COPIE toutes les lignes existantes, puis on remplace.
    // Les comptes existants sont conserves (sans mot de passe : ils pourront
    // en definir un via la reinitialisation geree par l'administrateur).
    disableForeignKeys: true,
    up(db) {
      // Les anciens e-mails n'etaient pas uniques : on ne garde l'e-mail que
      // sur la ligne la plus ancienne en cas de doublon (insensible a la casse).
      db.exec(`
        UPDATE users SET email = NULL
        WHERE email IS NOT NULL AND TRIM(email) = '';
        UPDATE users SET email = NULL
        WHERE email IS NOT NULL AND id NOT IN (
          SELECT MIN(id) FROM users WHERE email IS NOT NULL GROUP BY LOWER(TRIM(email))
        );
      `);
      db.exec(`
        CREATE TABLE users_new (
          id               INTEGER PRIMARY KEY AUTOINCREMENT,
          username         TEXT UNIQUE COLLATE NOCASE,
          email            TEXT UNIQUE COLLATE NOCASE,
          phone_key        TEXT UNIQUE,
          phone            TEXT,
          name             TEXT,
          password_hash    TEXT,
          role             TEXT NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer','seller','admin')),
          ai_persona       TEXT NOT NULL DEFAULT 'buyer' CHECK (ai_persona IN ('buyer','seller','both')),
          status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','banned','deleted')),
          status_reason    TEXT,
          suspended_until  TEXT,
          seller_status    TEXT NOT NULL DEFAULT 'none' CHECK (seller_status IN ('none','pending','approved','rejected','revoked')),
          shop_name        TEXT,
          shop_description TEXT,
          address          TEXT,
          city             TEXT,
          failed_logins    INTEGER NOT NULL DEFAULT 0,
          locked_until     TEXT,
          last_login_at    TEXT,
          created_at       TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO users_new (id, phone_key, name, email, ai_persona, created_at)
          SELECT id, phone_key, name, LOWER(TRIM(email)),
                 CASE WHEN role IN ('buyer','seller','both') THEN role ELSE 'buyer' END,
                 created_at
          FROM users;
        DROP TABLE users;
        ALTER TABLE users_new RENAME TO users;
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
      `);
    }
  },
  {
    id: 2,
    name: 'sessions_commerce_administration',
    up(db, { addColumnIfMissing }) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          token_hash    TEXT UNIQUE NOT NULL,          -- SHA-256 du jeton (jamais le jeton en clair)
          user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          ip            TEXT,
          user_agent    TEXT,
          created_at    TEXT NOT NULL DEFAULT (datetime('now')),
          last_seen_at  TEXT NOT NULL DEFAULT (datetime('now')),
          expires_at    TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

        CREATE TABLE IF NOT EXISTS password_resets (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash  TEXT UNIQUE NOT NULL,
          created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL, -- admin ayant genere le lien (sinon NULL)
          expires_at  TEXT NOT NULL,
          used_at     TEXT,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS categories (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          slug      TEXT UNIQUE NOT NULL,
          name      TEXT NOT NULL,
          position  INTEGER NOT NULL DEFAULT 0,
          active    INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS product_images (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          url         TEXT NOT NULL,
          file_name   TEXT,                       -- nom du fichier televerse (NULL pour une URL externe)
          position    INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

        CREATE TABLE IF NOT EXISTS cart_items (
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          quantity    INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
          added_at    TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, product_id)
        );

        CREATE TABLE IF NOT EXISTS orders (
          id               INTEGER PRIMARY KEY AUTOINCREMENT,
          reference        TEXT UNIQUE NOT NULL,
          user_id          INTEGER REFERENCES users(id) ON DELETE SET NULL,
          status           TEXT NOT NULL DEFAULT 'pending_payment'
                           CHECK (status IN ('pending_payment','paid','processing','shipped','delivered','cancelled')),
          payment_status   TEXT NOT NULL DEFAULT 'unpaid'
                           CHECK (payment_status IN ('unpaid','pending','paid','failed','refunded')),
          payment_method   TEXT NOT NULL DEFAULT 'wave',
          delivery_mode    TEXT NOT NULL,
          subtotal         INTEGER NOT NULL,
          shipping_fee     INTEGER NOT NULL,
          total            INTEGER NOT NULL,
          currency         TEXT NOT NULL DEFAULT 'XOF',
          customer_name    TEXT NOT NULL,
          customer_phone   TEXT NOT NULL,
          delivery_address TEXT,
          notes            TEXT,
          idempotency_key  TEXT,
          paid_at          TEXT,
          created_at       TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at       TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (user_id, idempotency_key)
        );
        CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
        CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

        CREATE TABLE IF NOT EXISTS order_items (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          product_id   INTEGER REFERENCES products(id) ON DELETE SET NULL,
          seller_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
          title        TEXT NOT NULL,           -- copie au moment de l'achat
          image_url    TEXT,
          unit_price   INTEGER NOT NULL,        -- prix applique, lu en base (jamais celui du navigateur)
          quantity     INTEGER NOT NULL CHECK (quantity > 0),
          subcategory  TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
        CREATE INDEX IF NOT EXISTS idx_order_items_seller ON order_items(seller_id);

        CREATE TABLE IF NOT EXISTS order_status_history (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          from_status  TEXT,
          to_status    TEXT NOT NULL,
          changed_by   INTEGER REFERENCES users(id) ON DELETE SET NULL,
          source       TEXT NOT NULL DEFAULT 'system',  -- 'buyer' | 'admin' | 'webhook' | 'system'
          note         TEXT,
          created_at   TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id);

        CREATE TABLE IF NOT EXISTS payments (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id      INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          provider      TEXT NOT NULL,                 -- 'wave' | 'wave_manual'
          provider_ref  TEXT UNIQUE,                   -- identifiant de session/transaction chez le prestataire
          amount        INTEGER NOT NULL,
          currency      TEXT NOT NULL DEFAULT 'XOF',
          status        TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','succeeded','failed','cancelled')),
          checkout_url  TEXT,
          confirmed_by  INTEGER REFERENCES users(id) ON DELETE SET NULL, -- admin (confirmation manuelle)
          last_event    TEXT,                          -- dernier evenement recu (sans donnees sensibles)
          created_at    TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

        CREATE TABLE IF NOT EXISTS admin_logs (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          admin_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
          action       TEXT NOT NULL,
          target_type  TEXT,
          target_id    INTEGER,
          details      TEXT,
          ip           TEXT,
          created_at   TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON admin_logs(created_at);

        CREATE TABLE IF NOT EXISTS notifications (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type        TEXT NOT NULL,
          title       TEXT NOT NULL,
          body        TEXT,
          link        TEXT,
          read_at     TEXT,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
      `);

      // Produits : proprietaire (vendeur), stock reel, statut de publication,
      // dimensions (calcul des frais de livraison), promotions.
      addColumnIfMissing('products', 'seller_id', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');
      addColumnIfMissing('products', 'stock', 'INTEGER NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'status', "TEXT NOT NULL DEFAULT 'active'");
      addColumnIfMissing('products', 'old_price', 'INTEGER');
      addColumnIfMissing('products', 'is_promo', 'INTEGER NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'weight', 'REAL NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'length', 'REAL NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'width', 'REAL NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'height', 'REAL NOT NULL DEFAULT 0');
      addColumnIfMissing('products', 'created_at', 'TEXT');
      addColumnIfMissing('products', 'updated_at', 'TEXT');
      db.exec(`
        UPDATE products SET created_at = datetime('now') WHERE created_at IS NULL;
        UPDATE products SET updated_at = datetime('now') WHERE updated_at IS NULL;
        CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
        CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
      `);

      // Favoris : rattachement par identifiant produit (le titre est conserve
      // pour le moteur de recommandations existant).
      addColumnIfMissing('favorites', 'product_id', 'INTEGER REFERENCES products(id) ON DELETE CASCADE');
      db.exec(`
        UPDATE favorites SET product_id = (SELECT p.id FROM products p WHERE p.title = favorites.product_title)
        WHERE product_id IS NULL;
      `);

      // Preferences d'affichage reellement appliquees par le frontend.
      addColumnIfMissing('user_preferences', 'text_size', "TEXT NOT NULL DEFAULT 'normal'");
      addColumnIfMissing('user_preferences', 'reduce_motion', "TEXT NOT NULL DEFAULT 'system'");
      addColumnIfMissing('user_preferences', 'nav_labels', 'INTEGER NOT NULL DEFAULT 1');
    }
  },
  {
    id: 3,
    name: 'catalogue_categories_et_completion',
    up(db) {
      const insCat = db.prepare('INSERT OR IGNORE INTO categories (slug, name, position) VALUES (?, ?, ?)');
      CATEGORIES.forEach(c => insCat.run(c.slug, c.name, c.position));
      // Categories deja utilisees par des produits mais inconnues de la liste.
      db.exec(`
        INSERT OR IGNORE INTO categories (slug, name, position)
        SELECT DISTINCT category, category, 99 FROM products WHERE category IS NOT NULL;
      `);
      // Complete (sans ecraser) les produits existants avec les donnees de
      // l'ancienne page : image, poids, dimensions, stock initial.
      const fill = db.prepare(`
        UPDATE products SET
          image_url = COALESCE(image_url, @image_url),
          weight = CASE WHEN weight = 0 THEN @weight ELSE weight END,
          length = CASE WHEN length = 0 THEN @length ELSE length END,
          width  = CASE WHEN width  = 0 THEN @width  ELSE width  END,
          height = CASE WHEN height = 0 THEN @height ELSE height END,
          description = CASE WHEN description IS NULL OR LENGTH(description) < LENGTH(@description)
                             THEN @description ELSE description END
        WHERE title = @title
      `);
      PRODUCTS.forEach(p => fill.run(p));
      db.exec(`UPDATE products SET stock = 10 WHERE stock = 0 AND in_stock = 1 AND seller_id IS NULL;`);
      db.exec(`
        INSERT OR IGNORE INTO product_images (product_id, url, position)
        SELECT id, image_url, 0 FROM products
        WHERE image_url IS NOT NULL AND id NOT IN (SELECT product_id FROM product_images);
      `);
    }
  },
  {
    id: 4,
    name: 'parametres_complets',
    up(db, { addColumnIfMissing }) {
      // Compte : prenom/nom separes, photo de profil, preferences d'achat.
      addColumnIfMissing('users', 'first_name', 'TEXT');
      addColumnIfMissing('users', 'last_name', 'TEXT');
      addColumnIfMissing('users', 'avatar_url', 'TEXT');
      addColumnIfMissing('users', 'preferred_delivery', 'TEXT');
      // Boutique : coordonnees professionnelles, logo, fermeture temporaire.
      addColumnIfMissing('users', 'shop_phone', 'TEXT');
      addColumnIfMissing('users', 'shop_email', 'TEXT');
      addColumnIfMissing('users', 'shop_logo_url', 'TEXT');
      addColumnIfMissing('users', 'shop_closed', 'INTEGER NOT NULL DEFAULT 0');
      addColumnIfMissing('users', 'shop_preparation_days', 'INTEGER');
      // Reprise de l'ancien nom complet dans "prenom" si rien n'est encore saisi.
      db.exec("UPDATE users SET first_name = name WHERE first_name IS NULL AND last_name IS NULL AND name IS NOT NULL AND status != 'deleted'");

      // Preferences : apparence, accessibilite, notifications, consentements.
      addColumnIfMissing('user_preferences', 'accent', "TEXT NOT NULL DEFAULT 'ocean'");
      addColumnIfMissing('user_preferences', 'high_contrast', 'INTEGER NOT NULL DEFAULT 0');
      addColumnIfMissing('user_preferences', 'date_format', "TEXT NOT NULL DEFAULT 'short'");
      addColumnIfMissing('user_preferences', 'timezone', "TEXT NOT NULL DEFAULT 'Africa/Abidjan'");
      addColumnIfMissing('user_preferences', 'notif_seller', 'INTEGER NOT NULL DEFAULT 1');
      addColumnIfMissing('user_preferences', 'notif_favorites', 'INTEGER NOT NULL DEFAULT 1');
      addColumnIfMissing('user_preferences', 'personalization', 'INTEGER NOT NULL DEFAULT 1');
      addColumnIfMissing('user_preferences', 'marketing_consent_at', 'TEXT');
      // Les promotions sont un consentement explicite (opt-in) : desactivees par defaut.
      db.exec("UPDATE user_preferences SET notif_promos = 0 WHERE marketing_consent_at IS NULL");

      db.exec(`
        CREATE TABLE IF NOT EXISTS login_events (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          success     INTEGER NOT NULL,
          reason      TEXT,                     -- 'password' | 'locked' | 'suspended' | 'banned'
          ip          TEXT,
          user_agent  TEXT,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_login_events_user ON login_events(user_id, id);

        CREATE TABLE IF NOT EXISTS addresses (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          label       TEXT NOT NULL,
          recipient   TEXT NOT NULL,
          phone       TEXT NOT NULL,
          line        TEXT NOT NULL,
          city        TEXT NOT NULL,
          is_default  INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);

        CREATE TABLE IF NOT EXISTS reports (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
          category    TEXT NOT NULL,
          message     TEXT NOT NULL,
          page        TEXT,
          status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
          admin_note  TEXT,
          created_at  TEXT NOT NULL DEFAULT (datetime('now')),
          resolved_at TEXT
        );
      `);

      // Ancienne adresse unique du profil -> premiere entree du carnet d'adresses.
      db.exec(`
        INSERT INTO addresses (user_id, label, recipient, phone, line, city, is_default)
        SELECT id, 'Principale', COALESCE(name, username, 'Moi'), COALESCE(phone, ''), address, COALESCE(city, ''), 1
        FROM users WHERE address IS NOT NULL AND status != 'deleted'
          AND id NOT IN (SELECT user_id FROM addresses);
      `);
    }
  }
];

function run(db, helpers) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id          INTEGER PRIMARY KEY,
      name        TEXT NOT NULL,
      applied_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  const applied = new Set(db.prepare('SELECT id FROM schema_migrations').all().map(r => r.id));

  for (const m of MIGRATIONS) {
    if (applied.has(m.id)) continue;
    // PRAGMA foreign_keys ne peut pas changer a l'interieur d'une transaction.
    if (m.disableForeignKeys) db.pragma('foreign_keys = OFF');
    try {
      db.transaction(() => {
        m.up(db, helpers);
        if (m.disableForeignKeys) {
          const problems = db.pragma('foreign_key_check');
          if (problems.length) throw new Error(`Incoherence de cles etrangeres apres migration ${m.id}`);
        }
        db.prepare('INSERT INTO schema_migrations (id, name) VALUES (?, ?)').run(m.id, m.name);
      })();
      console.log(`[migration] ${m.id} - ${m.name} appliquee.`);
    } finally {
      if (m.disableForeignKeys) db.pragma('foreign_keys = ON');
    }
  }
}

module.exports = { run, MIGRATIONS };
