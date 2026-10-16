// Authentification, sessions, preferences, protection des routes privees.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { setup, registerUser, createAdmin } from './helpers.js';

let ctx;
before(async () => { ctx = await setup(); });

test('inscription : validation des champs', async () => {
  const r = await ctx.client().post('/api/auth/register', { username: 'a', email: 'pas-un-email', password: '123' });
  assert.equal(r.status, 400);
  assert.ok(r.body.fields.username && r.body.fields.email && r.body.fields.password);
});

test('inscription avec confirmation d’e-mail : pas de session avant confirmation', async () => {
  ctx.supa.confirmEmails = true;
  const c = ctx.client();
  const r = await c.post('/api/auth/register', { username: 'Mariam', email: 'mariam@test.ci', password: 'motdepasse-solide' });
  assert.equal(r.status, 201);
  assert.equal(r.body.needsConfirmation, true);
  assert.equal((await c.get('/api/auth/me')).body.user, null);
  const [p] = await ctx.db.query("select role from profiles where username = 'Mariam'");
  assert.equal(p.role, 'buyer');
});

test('inscription : le champ role envoyé par le navigateur est ignoré', async () => {
  ctx.supa.confirmEmails = false;
  const c = ctx.client();
  const r = await c.post('/api/auth/register', { username: 'pirate', email: 'pirate@test.ci', password: 'motdepasse-solide', role: 'admin', seller_status: 'approved' });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'buyer');
  assert.equal(r.body.user.sellerStatus, 'none');
  assert.equal((await c.get('/api/admin/stats')).status, 403);
});

test('inscription : doublons refusés (insensible à la casse)', async () => {
  await registerUser(ctx, { username: 'Fatou', email: 'fatou@test.ci' });
  const r = await ctx.client().post('/api/auth/register', { username: 'fatou', email: 'FATOU@test.ci', password: 'motdepasse-solide' });
  assert.equal(r.status, 409);
  assert.ok(r.body.fields.username && r.body.fields.email);
});

test('connexion par e-mail et par nom d’utilisateur', async () => {
  await registerUser(ctx, { username: 'Awa', email: 'awa@test.ci', password: 'secret-awa-123' });
  const a = await ctx.client().post('/api/auth/login', { identifier: 'AWA@test.ci', password: 'secret-awa-123' });
  assert.equal(a.status, 200);
  assert.equal(a.body.user.username, 'Awa');
  const b = await ctx.client().post('/api/auth/login', { identifier: 'awa', password: 'secret-awa-123' });
  assert.equal(b.status, 200);
});

test('connexion : même message si compte inconnu ou mauvais mot de passe', async () => {
  const a = await ctx.client().post('/api/auth/login', { identifier: 'inconnu', password: 'xxxxxxxx' });
  const b = await ctx.client().post('/api/auth/login', { identifier: 'Awa', password: 'mauvais-mdp' });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.error, b.body.error);
});

test('verrouillage temporaire après 5 échecs', async () => {
  await registerUser(ctx, { username: 'Moussa', email: 'moussa@test.ci', password: 'bon-mot-de-passe' });
  const c = ctx.client();
  for (let i = 0; i < 5; i++) assert.equal((await c.post('/api/auth/login', { identifier: 'Moussa', password: 'faux' + i })).status, 401);
  const locked = await c.post('/api/auth/login', { identifier: 'Moussa', password: 'bon-mot-de-passe' });
  assert.equal(locked.status, 429);
  assert.equal(locked.body.code, 'ACCOUNT_LOCKED');
});

test('session : cookies HttpOnly + Secure, déconnexion effective même si le jeton est rejoué', async () => {
  ctx.supa.confirmEmails = false;
  const c = ctx.client();
  const r = await c.post('/api/auth/register', { username: 'Kone', email: 'kone@test.ci', password: 'motdepasse-solide' });
  const set = r.headers.getSetCookie().join(';');
  assert.match(set, /ap_at=/);
  assert.match(set, /HttpOnly/);
  assert.match(set, /Secure/);
  assert.match(set, /SameSite=Lax/);
  const saved = { ...c.cookies };
  assert.equal((await c.get('/api/auth/me')).body.user.username, 'Kone');
  await c.post('/api/auth/logout');
  const replay = ctx.client();
  replay.cookies = saved;
  assert.equal((await replay.get('/api/auth/me')).body.user, null);
  assert.equal((await replay.get('/api/account')).status, 401);
});

test('jeton d’accès expiré : renouvelé automatiquement grâce au cookie de renouvellement', async () => {
  const { client } = await registerUser(ctx);
  ctx.supa.expire(client.cookies.ap_at);
  const old = client.cookies.ap_at;
  const r = await client.get('/api/account');
  assert.equal(r.status, 200);
  assert.notEqual(client.cookies.ap_at, old);
});

test('routes privées refusées sans connexion', async () => {
  const c = ctx.client();
  for (const url of ['/api/account', '/api/favorites', '/api/cart', '/api/orders', '/api/seller/products', '/api/admin/users']) {
    assert.equal((await c.get(url)).status, 401, url);
  }
});

test('préférences : enregistrées, validées, consentement marketing horodaté, restauration', async () => {
  const { client } = await registerUser(ctx);
  assert.equal((await client.put('/api/account/preferences', { theme: 'rose' })).status, 400);
  await client.put('/api/account/preferences', { theme: 'light', textSize: 'large', navLabels: false, notifPromos: true });
  const p = (await client.get('/api/auth/me')).body.preferences;
  assert.equal(p.theme, 'light');
  assert.equal(p.accent, 'ocean');
  assert.equal(p.navLabels, false);
  assert.ok(p.marketingConsentAt);
  const reset = (await client.post('/api/account/preferences/reset-display')).body.preferences;
  assert.equal(reset.theme, 'dark');
  assert.equal(reset.notifPromos, true);
  assert.equal((await client.put('/api/account/preferences', { notifPromos: false })).body.preferences.marketingConsentAt, null);
});

test('changement de mot de passe : ferme les autres sessions', async () => {
  const { client, data } = await registerUser(ctx);
  const other = ctx.client();
  await other.post('/api/auth/login', { identifier: data.username, password: data.password });
  assert.equal((await other.get('/api/account')).status, 200);
  assert.equal((await client.post('/api/account/password', { currentPassword: 'faux-faux', newPassword: 'nouveau-mdp-123' })).status, 401);
  const ok = await client.post('/api/account/password', { currentPassword: data.password, newPassword: 'nouveau-mdp-123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.otherSessionsClosed, 1);
  assert.equal((await other.get('/api/account')).status, 401);
  assert.equal((await client.get('/api/account')).status, 200);
  assert.equal((await ctx.client().post('/api/auth/login', { identifier: data.username, password: 'nouveau-mdp-123' })).status, 200);
});

test('sessions actives : liste et déconnexion d’un autre appareil', async () => {
  const { client, data } = await registerUser(ctx);
  const other = ctx.client();
  await other.post('/api/auth/login', { identifier: data.username, password: data.password });
  const list = (await client.get('/api/account/sessions')).body.sessions;
  assert.equal(list.length, 2);
  const target = list.find(s => !s.current);
  assert.equal((await client.del(`/api/account/sessions/${target.id}`)).status, 200);
  assert.equal((await other.get('/api/account')).status, 401);
});

test('réinitialisation : lien de récupération, mot de passe changé, appareils déconnectés', async () => {
  const { client: admin } = await createAdmin(ctx);
  const { user, data, client } = await registerUser(ctx);
  const link = await admin.post(`/api/admin/users/${user.id}/reset-link`);
  assert.equal(link.status, 200);
  const token = new URL(link.body.resetUrl).hash.match(/access_token=([^&]+)/)[1];
  const r = await ctx.client().post('/api/auth/reset', { token, password: 'tout-nouveau-123' });
  assert.equal(r.status, 200);
  assert.equal((await client.get('/api/account')).status, 401);
  assert.equal((await ctx.client().post('/api/auth/login', { identifier: data.username, password: 'tout-nouveau-123' })).status, 200);
  assert.equal((await ctx.client().post('/api/auth/reset', { token: 'jeton-invalide-xxxxxxxxxxxxxxxx', password: 'encore-autre-123' })).status, 409);
});

test('mot de passe oublié : réponse identique, compte existant ou non', async () => {
  const a = await ctx.client().post('/api/auth/forgot', { identifier: 'Awa' });
  const b = await ctx.client().post('/api/auth/forgot', { identifier: 'personne-xyz' });
  assert.deepEqual(a.body, b.body);
  assert.ok(ctx.supa.sentRecovery.includes('awa@test.ci'));
});

test('CSRF : requête venant d’une autre origine refusée', async () => {
  const { client } = await registerUser(ctx);
  assert.equal((await client.put('/api/account/preferences', { theme: 'dark' }, { origin: 'https://site-malveillant.example' })).status, 403);
  assert.equal((await client.put('/api/account/preferences', { theme: 'dark' }, { origin: 'https://site.test' })).status, 200);
});

test('profil, adresses (principale unique), historique des connexions et alerte nouvel appareil', async () => {
  const a = await registerUser(ctx, { username: 'Seydou', email: 'seydou@test.ci', password: 'pass-seydou-1' });
  const b = await registerUser(ctx);
  const prof = await a.client.patch('/api/account/profile', { firstName: 'Fatou', lastName: 'Koné', preferredDelivery: 'bateau-premium' });
  assert.equal(prof.body.user.name, 'Fatou Koné');
  const addr = { label: 'Maison', recipient: 'Fatou Koné', phone: '0102030405', line: 'Cocody Riviera 2', city: 'Abidjan' };
  assert.equal((await a.client.post('/api/account/addresses', addr)).body.addresses[0].is_default, true);
  const r2 = await a.client.post('/api/account/addresses', { ...addr, label: 'Bureau', isDefault: true });
  assert.equal(r2.body.addresses.filter(x => x.is_default).length, 1);
  assert.equal((await b.client.del(`/api/account/addresses/${r2.body.addresses[0].id}`)).status, 404);
  await ctx.client().post('/api/auth/login', { identifier: 'Seydou', password: 'mauvais' });
  await ctx.client().post('/api/auth/login', { identifier: 'Seydou', password: 'pass-seydou-1' }, { 'user-agent': 'Navigateur-B' });
  const logins = (await a.client.get('/api/account/logins')).body.logins;
  assert.ok(logins.some(l => l.success === false));
  assert.ok((await a.client.get('/api/account/notifications')).body.notifications.some(n => n.type === 'security'));
});

test('signalement envoyé, visible et traité par l’admin', async () => {
  const { client: admin } = await createAdmin(ctx, 'Evane', 'evane@test.ci', 'evane-admin-solide-1');
  const { client } = await registerUser(ctx);
  assert.equal((await client.post('/api/account/reports', { category: 'bug', message: 'court' })).status, 400);
  assert.equal((await client.post('/api/account/reports', { category: 'bug', message: 'Le bouton panier ne répond pas.' })).status, 201);
  const list = await admin.get('/api/admin/reports');
  await admin.patch(`/api/admin/reports/${list.body.reports[0].id}`, { status: 'resolved', note: 'Corrigé' });
  assert.ok((await client.get('/api/account/notifications')).body.notifications.some(n => n.type === 'support'));
  assert.equal((await client.get('/api/admin/reports')).status, 403);
});

test('deux administrateurs (Ismo et Evane) : connexion par identifiant ou e-mail', async () => {
  await createAdmin(ctx);
  const i = await ctx.client().post('/api/auth/login', { identifier: 'ismo@test.ci', password: 'admin-tres-solide-123' });
  const e = await ctx.client().post('/api/auth/login', { identifier: 'Evane', password: 'evane-admin-solide-1' });
  assert.equal(i.body.user.role, 'admin');
  assert.equal(e.body.user.role, 'admin');
  assert.equal((await ctx.client().post('/api/auth/login', { identifier: 'Ismo', password: '' })).status, 400);
});

test('suppression de son compte : mot de passe exigé, identité Supabase supprimée', async () => {
  const { client, user, data } = await registerUser(ctx);
  assert.equal((await client.del('/api/account', { password: 'faux-mot-de-passe' })).status, 401);
  assert.equal((await client.del('/api/account', { password: data.password })).status, 200);
  assert.equal((await ctx.db.query('select 1 from auth.users where id = $1', [user.id])).length, 0);
  assert.equal((await ctx.db.query('select 1 from profiles where id = $1', [user.id])).length, 0);
});
