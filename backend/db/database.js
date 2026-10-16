/**
 * db/database.js
 * ----------------------------------------------------------------------------
 * Point d'entree UNIQUE vers la base de donnees.
 *
 * Pourquoi ce fichier existe :
 *   Tout le reste de l'application (repositories, routes, module ai/) ne doit
 *   JAMAIS importer 'better-sqlite3' directement. Il doit toujours passer par
 *   ce module. Ainsi, le jour ou vous voulez migrer vers PostgreSQL/Supabase,
 *   il suffit de reecrire CE SEUL fichier (memes methodes exportees) sans
 *   toucher au reste du code.
 *
 * Ordre d'initialisation :
 *   1. schema.sql        : tables d'origine (idempotent, IF NOT EXISTS) ;
 *   2. colonnes additives historiques (voir plus bas) ;
 *   3. db/migrations.js  : migrations versionnees, appliquees une seule fois
 *      chacune et tracees dans la table schema_migrations.
 *
 * Migration future vers Postgres/Supabase :
 *   - Remplacer better-sqlite3 par 'pg' (node-postgres) ou le client Supabase.
 *   - Garder les memes methodes : get(), all(), run(), exec(), transaction().
 *   - Adapter schema.sql (AUTOINCREMENT -> SERIAL, datetime('now') -> now()).
 * ----------------------------------------------------------------------------
 */

const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(__dirname, 'asriel.sqlite');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// 1. Schema d'origine (idempotent grace aux IF NOT EXISTS)
db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

// 2. Migration additive historique : "CREATE TABLE IF NOT EXISTS" ne modifie
// pas une table deja existante. Ces colonnes ont ete ajoutees par les
// premieres versions du backend ; on les ajoute si elles manquent, sans
// jamais toucher aux donnees existantes.
function columnExists(table, column) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  return cols.some(c => c.name === column);
}
function addColumnIfMissing(table, column, definition) {
  if (!columnExists(table, column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    console.log(`[migration] Colonne ajoutee : ${table}.${column}`);
  }
}

addColumnIfMissing('users', 'role', "TEXT NOT NULL DEFAULT 'buyer'");
addColumnIfMissing('conversations', 'title', 'TEXT');
addColumnIfMissing('messages', 'product_title', 'TEXT');
addColumnIfMissing('messages', 'user_role', 'TEXT');
addColumnIfMissing('products', 'vendor', "TEXT DEFAULT 'Asriel Paradise'");

// 3. Migrations versionnees
require('./migrations').run(db, { columnExists, addColumnIfMissing });

module.exports = {
  /** Retourne une seule ligne (ou undefined) */
  get(sql, params = []) {
    return db.prepare(sql).get(params);
  },
  /** Retourne toutes les lignes */
  all(sql, params = []) {
    return db.prepare(sql).all(params);
  },
  /** Execute un INSERT/UPDATE/DELETE, retourne { lastInsertRowid, changes } */
  run(sql, params = []) {
    return db.prepare(sql).run(params);
  },
  /** Execute du SQL brut (plusieurs instructions, sans parametres) */
  exec(sql) {
    return db.exec(sql);
  },
  /**
   * Execute fn() dans une transaction (BEGIN IMMEDIATE) : tout ou rien.
   * Utilise pour les commandes (verification du stock + decrement + creation)
   * afin d'eviter les incoherences lors d'operations simultanees.
   */
  transaction(fn) {
    return db.transaction(fn).immediate();
  },
  /** Ferme la base (tests, arret propre) */
  close() {
    db.close();
  },
  path: DB_PATH,
  /** Acces direct a l'instance (cas avances) */
  raw: db
};
