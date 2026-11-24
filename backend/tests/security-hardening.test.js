// Tests de sécurité et durcissement (CSRF, XSS sanitizer, Headers, Rôles, IP client).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { setup, registerUser, createAdmin } from './helpers.js';
import { safeImg } from '../../frontend/js/ui.js';
import { getClientIp } from '../src/middleware.js';

let ctx, admin;
before(async () => {
  ctx = await setup();
  admin = (await createAdmin(ctx)).client;
});

test('Sécurité Frontend : safeImg autorise les chemins sûrs et neutralise les injections', () => {
  // Chemins locaux autorisés
  assert.equal(safeImg('/img/products/macbook-pro-m4.jpg'), '/img/products/macbook-pro-m4.jpg');
  assert.equal(safeImg('img/products/iphone-16.jpg'), 'img/products/iphone-16.jpg');
  assert.equal(safeImg('/uploads/logos/shop-1.png'), '/uploads/logos/shop-1.png');
  assert.equal(safeImg('https://azriel-paradise.netlify.app/img/products/iphone-16.jpg'), 'https://azriel-paradise.netlify.app/img/products/iphone-16.jpg');

  // Tentatives d'injections et protocoles dangereux bloqués
  assert.equal(safeImg('javascript:alert(1)'), '');
  assert.equal(safeImg('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(safeImg('vbscript:msgbox(1)'), '');
  assert.equal(safeImg('file:///etc/passwd'), '');
  assert.equal(safeImg('//site-malveillant.com/image.png'), '');
  assert.equal(safeImg('../../secret.png'), '');
  assert.equal(safeImg('img/..\\..\\etc\\passwd'), '');
  assert.equal(safeImg(null), '');
  assert.equal(safeImg(undefined), '');
  assert.equal(safeImg(''), '');
});

test('Sécurité CSRF : blocage multi-niveaux via Sec-Fetch-Site et Referer', async () => {
  const { client } = await registerUser(ctx);

  // 1. Rejet immédiat si Sec-Fetch-Site est cross-site (même sans Origin)
  const crossSiteRes = await client.put('/api/account/preferences', { theme: 'light' }, {
    'sec-fetch-site': 'cross-site'
  });
  assert.equal(crossSiteRes.status, 403);
  assert.match(crossSiteRes.body.error, /Origine de la requête non autorisée/);

  // 2. Rejet si Referer provient d'une origine externe non autorisée (même sans Origin)
  const crossRefRes = await client.put('/api/account/preferences', { theme: 'light' }, {
    referer: 'https://site-attaquant.example/page.html'
  });
  assert.equal(crossRefRes.status, 403);

  // 3. Acceptation si Referer est valide (même origine ou autorisée)
  const validRefRes = await client.put('/api/account/preferences', { theme: 'light' }, {
    referer: 'https://site.test/account'
  });
  assert.equal(validRefRes.status, 200);

  // 4. Acceptation avec Sec-Fetch-Site same-origin
  const sameOriginRes = await client.put('/api/account/preferences', { theme: 'dark' }, {
    'sec-fetch-site': 'same-origin',
    origin: 'https://site.test'
  });
  assert.equal(sameOriginRes.status, 200);
});

test('En-têtes HTTP de sécurité renforcés présents sur les réponses API', async () => {
  const c = ctx.client();
  const res = await c.get('/api/health');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-frame-options'), 'DENY');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('x-xss-protection'), '0');
  assert.match(res.headers.get('cache-control'), /no-store/);
});

test('Extraction sécurisée de l IP cliente (priorité Netlify Edge)', () => {
  const mockReq1 = {
    req: {
      header: (name) => {
        if (name === 'x-nf-client-connection-ip') return '197.234.221.10';
        if (name === 'x-forwarded-for') return '1.2.3.4, 5.6.7.8';
        return null;
      }
    }
  };
  assert.equal(getClientIp(mockReq1), '197.234.221.10');

  const mockReq2 = {
    req: {
      header: (name) => {
        if (name === 'x-forwarded-for') return '197.234.221.15, 10.0.0.1';
        return null;
      }
    }
  };
  assert.equal(getClientIp(mockReq2), '197.234.221.15');

  const mockReq3 = { req: { header: () => null } };
  assert.equal(getClientIp(mockReq3), 'local');
});
