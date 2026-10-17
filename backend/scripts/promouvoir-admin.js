/**
 * node scripts/promouvoir-admin.js <identifiant> [--confirmer]
 * Donne le role administrateur a un compte, en GARDANT sa boutique s'il est vendeur.
 * Sans --confirmer : affiche seulement le compte trouve (aucune modification).
 * La connexion a la base est lue dans ../variables-netlify.env (jamais affichee).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

const here = path.dirname(fileURLToPath(import.meta.url));
const envFile = fs.readFileSync(path.join(here, '..', '..', 'variables-netlify.env'), 'utf8');
const url = (envFile.match(/^DATABASE_URL=(.+)$/m) || [])[1];
if (!url) { console.error('DATABASE_URL introuvable dans variables-netlify.env'); process.exit(1); }
const [username, flag] = process.argv.slice(2);
if (!username) { console.error('Usage : node scripts/promouvoir-admin.js <identifiant> [--confirmer]'); process.exit(1); }

const sql = postgres(url.trim(), { prepare: false, max: 1 });
try {
  const show = async () => (await sql`
    select p.username, p.role, p.seller_status, p.shop_name, p.status, (u.email_confirmed_at is not null) as email_confirme
      from public.profiles p join auth.users u on u.id = p.id where lower(p.username) = lower(${username})`)[0];
  const before = await show();
  if (!before) { console.log('Aucun compte avec cet identifiant.'); process.exit(2); }
  console.log('Avant :', before);
  if (flag === '--confirmer') {
    await sql`update public.profiles set role = 'admin', status = 'active', status_reason = null, updated_at = now() where lower(username) = lower(${username})`;
    console.log('Apres :', await show());
  }
} finally {
  await sql.end();
}
