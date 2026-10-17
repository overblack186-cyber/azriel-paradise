// Assemblage de l'API (Hono). Les dependances (base, client Supabase) sont
// injectees : la meme application tourne en production (Netlify) et en test.
import { Hono } from 'hono';
import { errorResponse } from './lib/http.js';
import { loadSession, securityHeaders, originCheck } from './middleware.js';
import { auth } from './routes/auth.js';
import { account } from './routes/account.js';
import { favorites, cart, ordersRoute } from './routes/shop.js';
import { payments } from './routes/payments.js';
import { seller } from './routes/seller.js';
import { admin } from './routes/admin.js';
import { products, searchRoute, memory, info } from './routes/catalog.js';
import { sellers, messages } from './routes/community.js';

export const VERSION = '3.0.0';

/**
 * @param getDb   (env) => db  (cree une connexion par requete)
 * @param getAuth (env) => client Supabase (Auth + Storage)
 */
export function createApp({ getDb, getAuth }) {
  const app = new Hono();

  app.onError((err, c) => errorResponse(err, c));
  app.use('/api/*', async (c, next) => {
    c.set('db', getDb(c.env, c));
    let client = null;
    c.set('auth', () => (client = client || getAuth(c.env)));
    try {
      await next();
    } finally {
      // Ferme la connexion a la base une fois la reponse preparee.
      const db = c.get('db');
      if (db && db.end) {
        let ctx = null;
        try { ctx = c.executionCtx; } catch { ctx = null; }
        if (ctx) ctx.waitUntil(db.end()); else await db.end();
      }
    }
  });
  app.use('/api/*', securityHeaders);
  // Le webhook Wave est appele par les serveurs de Wave (pas de session ni d'Origin).
  app.use('/api/*', async (c, next) => (c.req.path === '/api/payments/wave/webhook' ? next() : originCheck(c, next)));
  app.use('/api/*', async (c, next) => (c.req.path === '/api/payments/wave/webhook' || c.req.path === '/api/health' ? next() : loadSession(c, next)));

  app.get('/api/health', async (c) => {
    let database = 'ok';
    try { await c.get('db').query('select 1'); } catch (e) { database = 'indisponible'; console.error('[health] base :', e.message); }
    return c.json({ status: database === 'ok' ? 'ok' : 'degraded', database, service: 'azriel-paradise-api', version: VERSION, time: new Date().toISOString() }, database === 'ok' ? 200 : 503);
  });
  app.get('/api/info', (c) => info(c, VERSION));

  app.route('/api/auth', auth);
  app.route('/api/account', account);
  app.route('/api/favorites', favorites);
  app.route('/api/cart', cart);
  app.route('/api/orders', ordersRoute);
  app.route('/api/payments', payments);
  app.route('/api/seller', seller);
  app.route('/api/admin', admin);
  app.route('/api/products', products);
  app.route('/api/search', searchRoute);
  app.route('/api/memory', memory);
  app.route('/api/sellers', sellers);
  app.route('/api/messages', messages);

  app.all('/api/*', (c) => c.json({ ok: false, error: 'Route API inconnue.', code: 'NOT_FOUND' }, 404));
  return app;
}
