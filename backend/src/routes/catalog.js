// Lecture publique : catalogue, categories, fiche produit, recherche
// intelligente (fautes de frappe, synonymes), memoire de consultation, infos.
import { Hono } from 'hono';
import { parseId } from '../lib/validate.js';
import { badRequest, notFound, readJson } from '../lib/http.js';
import { publicProducts, publicProduct, listCategories, getPreferences } from '../repos.js';
import { search as runSearch } from '../search/searchEngine.js';

export const products = new Hono();

products.get('/', async (c) => {
  const db = c.get('db');
  const cat = c.req.query('category');
  const params = [];
  let extra = '';
  if (cat && cat !== 'all') { params.push(cat); extra += ` and p.category = $${params.length}`; }
  if (c.req.query('promo') === 'true') extra += ' and (p.is_promo or p.old_price is not null)';
  return c.json({ products: await publicProducts(db, extra, params) });
});

products.get('/categories', async (c) => c.json({ categories: await listCategories(c.get('db')) }));

products.get('/item/:id', async (c) => {
  const db = c.get('db');
  const product = await publicProduct(db, parseId(c.req.param('id')));
  if (!product) throw notFound('Produit introuvable.');
  const related = (await publicProducts(db, ' and p.category = $1 and p.id <> $2', [product.category, product.id])).slice(0, 4);
  return c.json({ product, related });
});

async function personalizationAllowed(c) {
  const u = c.get('user');
  if (!u) return true;
  return !!(await getPreferences(c.get('db'), u.id)).personalization;
}

export const searchRoute = new Hono();
searchRoute.get('/', async (c) => {
  const db = c.get('db');
  const q = c.req.query('q') || '';
  if (q.length > 200) throw badRequest('Recherche invalide.');
  const all = await publicProducts(db);
  const { results, correctedFrom, effectiveQuery } = runSearch(all, { query: q, category: c.req.query('category') || 'all' });
  if (q.trim().length >= 2 && await personalizationAllowed(c)) {
    const sid = (c.req.query('sessionId') || '').slice(0, 80) || null;
    await db.query('insert into search_history (user_id, session_id, query, corrected_to, results_count) values ($1, $2, $3, $4, $5)',
      [c.get('user')?.id || null, sid, q.slice(0, 200), correctedFrom || null, results.length]);
  }
  return c.json({ results, correctedFrom, effectiveQuery, count: results.length });
});

export const memory = new Hono();
memory.post('/viewed', async (c) => {
  const body = await readJson(c);
  const title = typeof body.productTitle === 'string' ? body.productTitle.slice(0, 200) : '';
  if (!title) throw badRequest('productTitle requis.');
  if (!(await personalizationAllowed(c))) return c.json({ ok: true, skipped: true });
  const sid = typeof body.sessionId === 'string' ? body.sessionId.slice(0, 80) : null;
  await c.get('db').query('insert into viewed_products (user_id, session_id, product_title) values ($1, $2, $3)', [c.get('user')?.id || null, sid, title]);
  return c.json({ ok: true });
});

export function info(c, version) {
  const env = c.env;
  return c.json({
    ok: true,
    version,
    supportWhatsapp: env.WHATSAPP_NUMBER || '2250173176867',
    supportEmail: env.SUPPORT_EMAIL || null,
    features: {
      emailReset: true, waveApi: !!env.WAVE_API_KEY, twoFactor: false,
      pushNotifications: false, emailNotifications: false, savedPaymentMethods: false
    },
    languages: ['fr'], currencies: ['XOF'], country: 'CI'
  });
}
