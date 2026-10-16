// OUTILS DE TEST UNIQUEMENT.
// - Base : vrai moteur PostgreSQL embarque (PGlite) avec le schema de production
//   (sql/schema.sql) et le catalogue de base.
// - Supabase Auth/Storage : remplace par une IMITATION en memoire qui respecte
//   le meme contrat que src/services/supabase.js (inscription, connexion,
//   jetons, sessions dans auth.sessions...). Elle ne sert qu'aux tests : en
//   production, c'est le vrai Supabase qui est appele.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.js';
import { AuthError } from '../src/services/supabase.js';
import { seedSql } from '../scripts/build-sql.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export async function createTestDb() {
  const pg = new PGlite();
  await pg.exec(fs.readFileSync(path.join(here, 'auth-stub.sql'), 'utf8'));
  await pg.exec(fs.readFileSync(path.join(here, '..', 'sql', 'schema.sql'), 'utf8'));
  await pg.exec(seedSql());
  let chain = Promise.resolve();
  const db = {
    query: async (text, params = []) => (await pg.query(text, params)).rows,
    // PGlite n'a qu'une connexion : les transactions sont executees l'une apres l'autre.
    tx: (fn) => {
      const run = chain.then(() => pg.transaction(async (t) => fn({ query: async (q, p = []) => (await t.query(q, p)).rows })));
      chain = run.catch(() => {});
      return run;
    },
    pg
  };
  return db;
}

/** Imitation de Supabase Auth + Storage, adossee aux tables auth.* de la base de test. */
export function createFakeSupabase(db) {
  const passwords = new Map();
  const tokens = new Map(); // jeton -> { sub, session_id, exp }
  const refresh = new Map(); // jeton de renouvellement -> session_id
  const uploads = new Map();
  const rand = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
  async function newSession(userId) {
    const [s] = await db.query('insert into auth.sessions (user_id) values ($1) returning id', [userId]);
    const at = `at_${rand()}`;
    const rt = `rt_${rand()}`;
    tokens.set(at, { sub: userId, session_id: s.id, exp: Math.floor(Date.now() / 1000) + 3600 });
    refresh.set(rt, s.id);
    return { accessToken: at, refreshToken: rt, expiresIn: 3600 };
  }
  const fake = {
    confirmEmails: true,
    sentRecovery: [],
    async signUp(email, password) {
      const [exists] = await db.query('select 1 from auth.users where lower(email) = lower($1)', [email]);
      if (exists) throw new AuthError(422, 'user_already_exists');
      const [u] = await db.query('insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id', [email]);
      passwords.set(u.id, password);
      return { userId: u.id, session: fake.confirmEmails ? null : await newSession(u.id) };
    },
    async signIn(email, password) {
      const [u] = await db.query('select id, banned_until from auth.users where lower(email) = lower($1)', [email]);
      if (!u || passwords.get(u.id) !== password) throw new AuthError(400, 'invalid_credentials');
      if (u.banned_until && new Date(u.banned_until) > new Date()) throw new AuthError(400, 'user_banned');
      return { userId: u.id, session: await newSession(u.id) };
    },
    async refresh(rt) {
      const sid = refresh.get(rt);
      const [s] = sid ? await db.query('select user_id from auth.sessions where id = $1', [sid]) : [];
      if (!s) throw new AuthError(400, 'invalid_grant');
      const at = `at_${rand()}`;
      tokens.set(at, { sub: s.user_id, session_id: sid, exp: Math.floor(Date.now() / 1000) + 3600 });
      return { userId: s.user_id, session: { accessToken: at, refreshToken: rt, expiresIn: 3600 } };
    },
    async verify(token) {
      const t = tokens.get(token);
      return t && t.exp > Date.now() / 1000 ? t : null;
    },
    expire(token) { const t = tokens.get(token); if (t) t.exp = 0; },
    async sendRecovery(email) { fake.sentRecovery.push(email); },
    async generateRecoveryLink(email) {
      const [u] = await db.query('select id from auth.users where lower(email) = lower($1)', [email]);
      const at = `at_${rand()}`;
      tokens.set(at, { sub: u.id, session_id: null, exp: Math.floor(Date.now() / 1000) + 3600 });
      return `https://site.test/#access_token=${at}&type=recovery`;
    },
    async updateUser(userId, attrs) {
      if (attrs.password) passwords.set(userId, attrs.password);
      if (attrs.email) await db.query('update auth.users set email = $1 where id = $2', [attrs.email, userId]);
      if (attrs.ban_duration) {
        await db.query("update auth.users set banned_until = case when $1 = 'none' then null else now() + interval '100 years' end where id = $2", [attrs.ban_duration, userId]);
      }
    },
    async deleteUser(userId) { await db.query('delete from auth.users where id = $1', [userId]); },
    async upload(p, bytes) { uploads.set(p, bytes.length); return `https://storage.test/images/${p}`; },
    async remove(p) { uploads.delete(p); },
    pathFromUrl: (url) => (url && url.startsWith('https://storage.test/images/') ? url.slice('https://storage.test/images/'.length) : null),
    uploads
  };
  return fake;
}

export async function setup(envOverrides = {}) {
  const db = await createTestDb();
  const supa = createFakeSupabase(db);
  const env = { RATE_LIMIT_DISABLED: 'true', WHATSAPP_NUMBER: '2250103434830', WAVE_WEBHOOK_SECRET: 'secret-webhook-de-test', ...envOverrides };
  const app = createApp({ getDb: () => db, getAuth: () => supa });
  return { db, supa, env, app, client: () => new Client(app, env) };
}

export class Client {
  constructor(app, env) { this.app = app; this.env = env; this.cookies = {}; }
  async req(method, url, body, headers = {}) {
    const h = { ...headers };
    const jar = Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; ');
    if (jar) h.cookie = jar;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { h['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await this.app.fetch(new Request(`https://site.test${url}`, { method, headers: h, body: payload }), this.env);
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const i = pair.indexOf('=');
      const name = pair.slice(0, i); const value = pair.slice(i + 1);
      if (/Max-Age=0/i.test(c) || !value) delete this.cookies[name]; else this.cookies[name] = value;
    }
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* corps non JSON */ }
    return { status: res.status, body: json, headers: res.headers };
  }
  get(u, h) { return this.req('GET', u, undefined, h); }
  post(u, b, h) { return this.req('POST', u, b ?? {}, h); }
  put(u, b, h) { return this.req('PUT', u, b ?? {}, h); }
  patch(u, b, h) { return this.req('PATCH', u, b ?? {}, h); }
  del(u, b, h) { return this.req('DELETE', u, b, h); }
}

let n = 0;
export async function registerUser(ctx, overrides = {}) {
  n += 1;
  ctx.supa.confirmEmails = false;
  const c = ctx.client();
  const data = { username: `user${n}_${Date.now() % 100000}`, email: `user${n}_${Date.now() % 100000}@test.ci`, password: 'motdepasse-solide', ...overrides };
  const r = await c.post('/api/auth/register', data);
  if (r.status !== 201) throw new Error(`register ${r.status} ${JSON.stringify(r.body)}`);
  return { client: c, user: r.body.user, data };
}

/** Cree un compte puis le promeut admin, comme le script supabase/promouvoir-administrateur.sql. */
export async function createAdmin(ctx, username = 'Ismo', email = 'ismo@test.ci', password = 'admin-tres-solide-123') {
  const [exists] = await ctx.db.query('select id from profiles where lower(username) = lower($1)', [username]);
  if (!exists) await registerUser(ctx, { username, email, password });
  await ctx.db.query("update profiles set role = 'admin' where lower(username) = lower($1)", [username]);
  const c = ctx.client();
  const r = await c.post('/api/auth/login', { identifier: username, password });
  if (r.status !== 200) throw new Error(`admin login ${r.status} ${JSON.stringify(r.body)}`);
  return { client: c, password };
}
