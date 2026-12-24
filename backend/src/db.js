// Acces PostgreSQL (Supabase). DATABASE_URL = chaine du "pooler" Supabase
// (mode transaction, port 6543), adaptee aux fonctions sans serveur.
// Interface commune a la production et aux tests :
//   db.query(sql, params) -> tableau de lignes
//   db.tx(async (tx) => { ... })  -> transaction (tout ou rien)
import postgres from 'postgres';

export function createDb(connectionString, options = {}) {
  const sql = postgres(connectionString, {
    max: 5,
    prepare: options.prepare ?? false, // false : pooler "transaction" ; true : Hyperdrive
    fetch_types: false,  // evite une requete supplementaire a chaque connexion
    idle_timeout: 10,
    connect_timeout: 10
  });
  const wrap = (s) => ({ query: (text, params = []) => s.unsafe(text, params) });
  return {
    query: (text, params = []) => sql.unsafe(text, params),
    tx: (fn) => sql.begin((tx) => fn(wrap(tx))),
    end: () => sql.end({ timeout: 5 })
  };
}
