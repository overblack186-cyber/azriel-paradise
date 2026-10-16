/**
 * scripts/build-sql.js  ->  npm run build:sql
 * Assemble le fichier unique a coller dans Supabase (SQL Editor) :
 *   supabase/azriel-paradise.sql = schema + droits/stockage Supabase + catalogue de base.
 * Le catalogue n'est insere que si la table des produits est vide : rejouer le
 * script ne duplique ni n'ecrase rien.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, PRODUCTS, INITIAL_STOCK } from '../src/data/catalog.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

export function seedSql() {
  const cats = CATEGORIES.map(c => `  insert into public.categories (slug, name, position) values (${q(c.slug)}, ${q(c.name)}, ${c.position}) on conflict (slug) do nothing;`).join('\n');
  const prods = PRODUCTS.map(p => `    insert into public.products (title, category, subcategory, brand, price, stock, description, image_url, weight, length, width, height, status)
      values (${q(p.title)}, ${q(p.category)}, ${q(p.subcategory)}, ${q(p.brand)}, ${p.price}, ${INITIAL_STOCK}, ${q(p.description)}, ${q(p.image_url)}, ${p.weight}, ${p.length}, ${p.width}, ${p.height}, ${q(p.status || 'active')});`).join('\n');
  return `-- ---------------------------------------------------------------- Catalogue de base
do $seed$
begin
${cats}
  if not exists (select 1 from public.products) then
${prods}
    insert into public.product_images (product_id, url, position)
      select id, image_url, 0 from public.products where image_url is not null;
  end if;
end $seed$;
`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = [
    '-- AZRIEL PARADISE — script complet a executer dans Supabase > SQL Editor > New query > Run.',
    '-- Fichier genere par backend/scripts/build-sql.js (npm run build:sql). Rejouable sans perte.',
    fs.readFileSync(path.join(root, 'sql', 'schema.sql'), 'utf8'),
    fs.readFileSync(path.join(root, 'sql', 'supabase-only.sql'), 'utf8'),
    seedSql()
  ].join('\n');
  const dest = path.join(root, '..', 'supabase', 'azriel-paradise.sql');
  fs.writeFileSync(dest, out);
  console.log('Ecrit :', path.relative(process.cwd(), dest));
}
