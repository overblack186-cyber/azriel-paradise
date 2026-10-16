/**
 * tests/helpers.js
 * ----------------------------------------------------------------------------
 * Demarre l'application sur un port libre avec une base SQLite TEMPORAIRE
 * (jamais la vraie base du projet) et fournit un petit client HTTP qui garde
 * les cookies, comme un navigateur.
 * ----------------------------------------------------------------------------
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

function setupEnv(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'azriel-test-'));
  process.env.DB_PATH = path.join(dir, 'test.sqlite');
  process.env.UPLOAD_DIR = path.join(dir, 'uploads');
  process.env.NODE_ENV = 'test';
  process.env.RATE_LIMIT_DISABLED = 'true';
  delete process.env.WAVE_API_KEY;
  delete process.env.SMTP_HOST;
  Object.assign(process.env, extra);
  return dir;
}

async function startServer() {
  const { createApp } = require('../app');
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base, close: () => new Promise((r) => server.close(r)) };
}

class Client {
  constructor(base) {
    this.base = base;
    this.cookie = '';
  }

  async req(method, url, body, headers = {}) {
    const h = { ...headers };
    if (this.cookie) h.cookie = this.cookie;
    let payload;
    if (body !== undefined) {
      h['content-type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const res = await fetch(this.base + url, { method, headers: h, body: payload });
    const set = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    for (const c of set) {
      const [pair] = c.split(';');
      const [name, value] = pair.split('=');
      if (name === 'ap_session') this.cookie = value ? `ap_session=${value}` : '';
    }
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* corps non JSON */ }
    return { status: res.status, body: json, text, headers: res.headers };
  }

  get(url, h) { return this.req('GET', url, undefined, h); }
  post(url, b, h) { return this.req('POST', url, b ?? {}, h); }
  put(url, b, h) { return this.req('PUT', url, b ?? {}, h); }
  patch(url, b, h) { return this.req('PATCH', url, b ?? {}, h); }
  del(url, b, h) { return this.req('DELETE', url, b, h); }
}

let counter = 0;
async function registerUser(base, overrides = {}) {
  counter += 1;
  const c = new Client(base);
  const data = {
    username: `user${counter}_${Date.now() % 100000}`,
    email: `user${counter}_${Date.now() % 100000}@test.ci`,
    password: 'motdepasse-solide',
    ...overrides
  };
  const r = await c.post('/api/auth/register', data);
  if (r.status !== 201) throw new Error(`register ${r.status} ${r.text}`);
  return { client: c, user: r.body.user, data };
}

/** Cree un administrateur directement en base (equivalent du script create-admin). */
async function createAdmin(base, username = 'Ismo', email = 'ismo@test.ci', password = 'admin-tres-solide-123') {
  const userRepo = require('../db/repositories/userRepository');
  const { hashPassword } = require('../lib/security');
  if (!userRepo.findByIdentifier(username)) {
    userRepo.create({ username, email, passwordHash: await hashPassword(password), role: 'admin' });
  }
  const c = new Client(base);
  const r = await c.post('/api/auth/login', { identifier: username, password });
  if (r.status !== 200) throw new Error(`admin login ${r.status} ${r.text}`);
  return { client: c, password };
}

module.exports = { setupEnv, startServer, Client, registerUser, createAdmin };
