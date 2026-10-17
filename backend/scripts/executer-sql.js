/**
 * node scripts/executer-sql.js <fichier.sql>
 * Execute un fichier SQL sur la base Supabase. La connexion est lue dans
 * ../variables-netlify.env et n'est jamais affichee.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = fs.readFileSync(path.join(here, '..', '..', 'variables-netlify.env'), 'utf8');
const url = (envFile.match(/^DATABASE_URL=(.+)$/m) || [])[1];
const file = process.argv[2];
if (!url || !file) { console.error('Usage : node scripts/executer-sql.js <fichier.sql> (DATABASE_URL dans variables-netlify.env)'); process.exit(1); }

const sql = postgres(url.trim(), { prepare: false, max: 1 });
try {
  const res = await sql.unsafe(fs.readFileSync(file, 'utf8'));
  console.log('OK :', res.count ?? res.length ?? 0, 'ligne(s) touchee(s).');
} catch (e) {
  console.error('ECHEC :', e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
