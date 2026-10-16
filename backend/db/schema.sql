-- ============================================================================
-- Asriel Paradise - Schema de base de donnees
-- ----------------------------------------------------------------------------
-- Ecrit en SQL portable (types simples, pas de fonctions specifiques a SQLite)
-- afin de pouvoir etre rejoue quasiment tel quel sur PostgreSQL / Supabase :
--   - INTEGER PRIMARY KEY AUTOINCREMENT (SQLite) <-> SERIAL PRIMARY KEY (Postgres)
--   - TEXT                                        <-> TEXT (identique)
--   - Horodatage stocke en TEXT ISO-8601           <-> TIMESTAMPTZ (a adapter)
-- Voir db/database.js pour la couche d'acces qui isole ces differences.
-- ============================================================================

-- Utilisateurs : definition d'ORIGINE. La table est reconstruite par la
-- migration 1 (db/migrations.js) : identifiant, e-mail, mot de passe hache,
-- role d'autorisation, statut (suspension/bannissement), espace vendeur.
-- Les autres tables ajoutees depuis (sessions, commandes, paiements...) sont
-- egalement definies dans db/migrations.js.
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  phone_key     TEXT UNIQUE NOT NULL,   -- cle canonique du telephone (voir normalizePhone frontend)
  name          TEXT,
  email         TEXT,
  role          TEXT NOT NULL DEFAULT 'buyer', -- 'buyer' | 'seller' | 'both' - utilise pour adapter le ton de l'IA
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Preferences utilisateur (theme, langue, notifications, marques favorites...)
CREATE TABLE IF NOT EXISTS user_preferences (
  user_id       INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme         TEXT DEFAULT 'dark',
  language      TEXT DEFAULT 'fr',
  currency      TEXT DEFAULT 'FCFA',
  notif_promos      INTEGER DEFAULT 1,
  notif_new_products INTEGER DEFAULT 1,
  notif_orders      INTEGER DEFAULT 1,
  favorite_brands   TEXT DEFAULT '[]', -- JSON string
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Conversations avec l'assistant IA
CREATE TABLE IF NOT EXISTS conversations (
  id            TEXT PRIMARY KEY,       -- identifiant genere cote client (nanoid), permet le mode invite
  user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title         TEXT,                   -- resume court auto-genere (premier message), pour la liste "reprendre une conversation"
  started_at    TEXT NOT NULL DEFAULT (datetime('now')),
  last_message_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Messages d'une conversation (memoire de contexte de l'IA)
CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK(role IN ('user','assistant')),
  content         TEXT NOT NULL,
  intent          TEXT,                 -- intention detectee par le moteur NLU (debug / analytics)
  product_title   TEXT,                 -- produit dont il est question dans ce message (memoire de contexte)
  user_role       TEXT,                 -- 'buyer'|'seller' : casquette de l'utilisateur au moment du message
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Historique de recherche
CREATE TABLE IF NOT EXISTS search_history (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
  session_id    TEXT,                   -- identifiant de session invite (si pas connecte)
  query         TEXT NOT NULL,
  corrected_to  TEXT,                   -- si une correction orthographique a ete appliquee
  results_count INTEGER DEFAULT 0,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Produits consultes (fiches ouvertes)
CREATE TABLE IF NOT EXISTS viewed_products (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id) ON DELETE CASCADE,
  session_id    TEXT,
  product_title TEXT NOT NULL,
  viewed_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Favoris cote backend (le frontend garde les siens en localStorage ; cette
-- table permet au RecommendationEngine de raisonner sur les favoris meme
-- pour un usage 100% API, sans dependre du navigateur)
CREATE TABLE IF NOT EXISTS favorites (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_title TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, product_title)
);

-- Catalogue produit (source de verite cote backend pour la recherche/l'IA ;
-- le frontend garde son propre catalogue HTML tant que la migration complete
-- du panier/favoris n'est pas faite - voir README.md)
CREATE TABLE IF NOT EXISTS products (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT UNIQUE NOT NULL,
  category      TEXT NOT NULL,
  subcategory   TEXT,
  brand         TEXT,
  vendor        TEXT DEFAULT 'Asriel Paradise', -- prepare une future place de marche multi-vendeurs
  price         INTEGER NOT NULL,
  in_stock      INTEGER DEFAULT 1,
  description   TEXT,
  image_url     TEXT
);

CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_search_user ON search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_viewed_user ON viewed_products(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);
