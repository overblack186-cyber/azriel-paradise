/**
 * Authentification, sessions, preferences, protection des routes privees.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setupEnv, startServer, Client, registerUser, createAdmin } = require('./helpers');

setupEnv();
let srv;
before(async () => { srv = await startServer(); });
after(async () => { await srv.close(); require('../db/database').close(); });

test('inscription : validation des champs', async () => {
  const c = new Client(srv.base);
  const r = await c.post('/api/auth/register', { username: 'a', email: 'pas-un-email', password: '123' });
  assert.equal(r.status, 400);
  assert.equal(r.body.ok, false);
  assert.ok(r.body.fields.username && r.body.fields.email && r.body.fields.password);
});

test('inscription : le champ role envoye par le navigateur est ignore', async () => {
  const c = new Client(srv.base);
  const r = await c.post('/api/auth/register', {
    username: 'pirate', email: 'pirate@test.ci', password: 'motdepasse-solide', role: 'admin', seller_status: 'approved'
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'buyer');
  assert.equal(r.body.user.sellerStatus, 'none');
  const admin = await c.get('/api/admin/stats');
  assert.equal(admin.status, 403);
});

test('inscription : doublons refuses (nom et e-mail, insensible a la casse)', async () => {
  await registerUser(srv.base, { username: 'Fatou', email: 'fatou@test.ci' });
  const c = new Client(srv.base);
  const r = await c.post('/api/auth/register', { username: 'fatou', email: 'FATOU@test.ci', password: 'motdepasse-solide' });
  assert.equal(r.status, 409);
  assert.ok(r.body.fields.username && r.body.fields.email);
});

test('connexion par e-mail et par nom d’utilisateur, mot de passe hache', async () => {
  await registerUser(srv.base, { username: 'Awa', email: 'awa@test.ci', password: 'secret-awa-123' });
  const byEmail = await new Client(srv.base).post('/api/auth/login', { identifier: 'AWA@test.ci', password: 'secret-awa-123' });
  assert.equal(byEmail.status, 200);
  assert.equal(byEmail.body.user.username, 'Awa');
  const byName = await new Client(srv.base).post('/api/auth/login', { identifier: 'awa', password: 'secret-awa-123' });
  assert.equal(byName.status, 200);
  const row = require('../db/database').get("SELECT password_hash FROM users WHERE username = 'Awa'");
  assert.match(row.password_hash, /^scrypt\$/);
  assert.ok(!row.password_hash.includes('secret-awa-123'));
});

test('connexion : message identique si compte inconnu ou mauvais mot de passe', async () => {
  const a = await new Client(srv.base).post('/api/auth/login', { identifier: 'inconnu', password: 'xxxxxxxx' });
  const b = await new Client(srv.base).post('/api/auth/login', { identifier: 'Awa', password: 'mauvais-mdp' });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.body.error, b.body.error);
});

test('verrouillage temporaire apres 5 echecs', async () => {
  await registerUser(srv.base, { username: 'Moussa', email: 'moussa@test.ci', password: 'bon-mot-de-passe' });
  const c = new Client(srv.base);
  for (let i = 0; i < 5; i++) {
    const r = await c.post('/api/auth/login', { identifier: 'Moussa', password: 'faux' + i });
    assert.equal(r.status, 401);
  }
  const locked = await c.post('/api/auth/login', { identifier: 'Moussa', password: 'bon-mot-de-passe' });
  assert.equal(locked.status, 429);
  assert.equal(locked.body.code, 'ACCOUNT_LOCKED');
});

test('session : cookie HttpOnly, /me, deconnexion effective', async () => {
  const c = new Client(srv.base);
  const r = await c.post('/api/auth/register', { username: 'Kone', email: 'kone@test.ci', password: 'motdepasse-solide' });
  const setCookie = r.headers.getSetCookie().join(';');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Lax/);
  const token = c.cookie;
  assert.equal((await c.get('/api/auth/me')).body.user.username, 'Kone');
  await c.post('/api/auth/logout');
  // L'ancien jeton ne doit plus fonctionner, meme renvoye manuellement.
  const replay = new Client(srv.base);
  replay.cookie = token;
  assert.equal((await replay.get('/api/auth/me')).body.user, null);
  assert.equal((await replay.get('/api/account')).status, 401);
});

test('routes privees refusees sans connexion', async () => {
  const c = new Client(srv.base);
  for (const url of ['/api/account', '/api/favorites', '/api/cart', '/api/orders', '/api/seller/products', '/api/admin/users']) {
    const r = await c.get(url);
    assert.equal(r.status, 401, url);
  }
});

test('preferences : enregistrees, validees et conservees', async () => {
  const { client } = await registerUser(srv.base);
  const bad = await client.put('/api/account/preferences', { theme: 'rose' });
  assert.equal(bad.status, 400);
  const r = await client.put('/api/account/preferences', { theme: 'light', textSize: 'large', navLabels: false, notifOrders: false });
  assert.equal(r.status, 200);
  const me = await client.get('/api/auth/me');
  const p = me.body.preferences;
  assert.equal(p.theme, 'light');
  assert.equal(p.textSize, 'large');
  assert.equal(p.navLabels, false);
  assert.equal(p.notifOrders, false);
  assert.equal(p.accent, 'ocean'); // bleu d'origine par defaut
  assert.equal(p.notifPromos, false); // opt-in
  // Reconnexion : les preferences sont relues depuis la base
  await client.post('/api/auth/logout');
  const reset = await client.post('/api/account/preferences/reset-display');
  assert.equal(reset.status, 401);
});

test('preferences : restauration de l’affichage, consentement marketing horodate', async () => {
  const { client } = await registerUser(srv.base);
  await client.put('/api/account/preferences', { theme: 'light', accent: 'rose', highContrast: true, notifPromos: true });
  const withConsent = (await client.get('/api/account/preferences')).body.preferences;
  assert.ok(withConsent.marketingConsentAt);
  const r = await client.post('/api/account/preferences/reset-display');
  assert.equal(r.body.preferences.theme, 'dark');
  assert.equal(r.body.preferences.accent, 'ocean');
  assert.equal(r.body.preferences.highContrast, false);
  assert.equal(r.body.preferences.notifPromos, true); // consentement non touche
  const off = await client.put('/api/account/preferences', { notifPromos: false });
  assert.equal(off.body.preferences.marketingConsentAt, null);
});

test('profil : prenom/nom, carnet d’adresses (adresse principale), isole par compte', async () => {
  const a = await registerUser(srv.base);
  const b = await registerUser(srv.base);
  const prof = await a.client.patch('/api/account/profile', { firstName: 'Fatou', lastName: 'Koné', preferredDelivery: 'bateau-premium' });
  assert.equal(prof.body.user.name, 'Fatou Koné');
  assert.equal(prof.body.user.preferredDelivery, 'bateau-premium');
  const addr = { label: 'Maison', recipient: 'Fatou Koné', phone: '0102030405', line: 'Cocody Riviera 2', city: 'Abidjan' };
  const r1 = await a.client.post('/api/account/addresses', addr);
  assert.equal(r1.body.addresses[0].is_default, true);
  const r2 = await a.client.post('/api/account/addresses', { ...addr, label: 'Bureau', isDefault: true });
  assert.equal(r2.body.addresses.find(x => x.label === 'Bureau').is_default, true);
  assert.equal(r2.body.addresses.filter(x => x.is_default).length, 1);
  const id = r2.body.addresses[0].id;
  assert.equal((await b.client.del(`/api/account/addresses/${id}`)).status, 404);
  assert.equal((await b.client.get('/api/account/addresses')).body.addresses.length, 0);
});

test('securite : historique des connexions et alerte nouvel appareil', async () => {
  const { data } = await registerUser(srv.base, { username: 'Seydou', email: 'seydou@test.ci', password: 'pass-seydou-1' });
  const c = new Client(srv.base);
  await c.post('/api/auth/login', { identifier: 'Seydou', password: 'mauvais' });
  await c.post('/api/auth/login', { identifier: 'Seydou', password: data.password }, { 'user-agent': 'Navigateur-A' });
  await c.post('/api/auth/login', { identifier: 'Seydou', password: data.password }, { 'user-agent': 'Navigateur-B' });
  const logins = (await c.get('/api/account/logins')).body.logins;
  assert.equal(logins.length, 3);
  assert.equal(logins[2].success, false);
  const notes = (await c.get('/api/account/notifications')).body.notifications;
  assert.ok(notes.some(n => n.type === 'security' && /Nouvelle connexion/.test(n.title)));
});

test('aide : signalement d’un probleme, visible par l’admin', async () => {
  const { client: admin } = await createAdmin(srv.base, 'Evane', 'evane@test.ci', 'evane-admin-solide-1');
  const { client } = await registerUser(srv.base);
  assert.equal((await client.post('/api/account/reports', { category: 'bug', message: 'court' })).status, 400);
  const r = await client.post('/api/account/reports', { category: 'bug', message: 'Le bouton panier ne répond pas sur mobile.' });
  assert.equal(r.status, 201);
  const list = await admin.get('/api/admin/reports');
  assert.equal(list.body.reports.length, 1);
  await admin.patch(`/api/admin/reports/${list.body.reports[0].id}`, { status: 'resolved', note: 'Corrigé' });
  assert.ok((await client.get('/api/account/notifications')).body.notifications.some(n => n.type === 'support'));
  assert.equal((await client.get('/api/admin/reports')).status, 403);
});

test('deux administrateurs (Ismo et Evane) coexistent', async () => {
  await createAdmin(srv.base); // Ismo
  const ismo = await new Client(srv.base).post('/api/auth/login', { identifier: 'ismo@test.ci', password: 'admin-tres-solide-123' });
  const evane = await new Client(srv.base).post('/api/auth/login', { identifier: 'Evane', password: 'evane-admin-solide-1' });
  assert.equal(ismo.body.user.role, 'admin');
  assert.equal(evane.body.user.role, 'admin');
});

test('changement de mot de passe : ferme les autres sessions', async () => {
  const { client, data } = await registerUser(srv.base);
  const other = new Client(srv.base);
  await other.post('/api/auth/login', { identifier: data.username, password: data.password });
  assert.equal((await other.get('/api/account')).status, 200);
  const wrong = await client.post('/api/account/password', { currentPassword: 'faux-faux', newPassword: 'nouveau-mdp-123' });
  assert.equal(wrong.status, 401);
  const ok = await client.post('/api/account/password', { currentPassword: data.password, newPassword: 'nouveau-mdp-123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.otherSessionsClosed, 1);
  assert.equal((await other.get('/api/account')).status, 401);
  assert.equal((await client.get('/api/account')).status, 200);
});

test('reinitialisation : lien genere par l’admin, usage unique', async () => {
  const { client: admin } = await createAdmin(srv.base);
  const { user, data } = await registerUser(srv.base);
  const link = await admin.post(`/api/admin/users/${user.id}/reset-link`);
  assert.equal(link.status, 200);
  const token = link.body.resetUrl.split('/#/reset/')[1];
  const r = await new Client(srv.base).post('/api/auth/reset', { token, password: 'tout-nouveau-123' });
  assert.equal(r.status, 200);
  const again = await new Client(srv.base).post('/api/auth/reset', { token, password: 'encore-autre-123' });
  assert.equal(again.status, 409);
  const login = await new Client(srv.base).post('/api/auth/login', { identifier: data.username, password: 'tout-nouveau-123' });
  assert.equal(login.status, 200);
});

test('forgot : reponse identique, compte existant ou non', async () => {
  const a = await new Client(srv.base).post('/api/auth/forgot', { identifier: 'Awa' });
  const b = await new Client(srv.base).post('/api/auth/forgot', { identifier: 'personne-xyz' });
  assert.equal(a.status, 200);
  assert.deepEqual(a.body, b.body);
});

test('CSRF : requete venant d’une autre origine refusee', async () => {
  const { client } = await registerUser(srv.base);
  const r = await client.put('/api/account/preferences', { theme: 'dark' }, { origin: 'https://site-malveillant.example' });
  assert.equal(r.status, 403);
  const same = await client.put('/api/account/preferences', { theme: 'dark' }, { origin: srv.base });
  assert.equal(same.status, 200);
});

test('l’IA ne peut pas changer le role d’autorisation', async () => {
  const { client, user } = await registerUser(srv.base);
  const r = await client.post('/api/chat', { conversationId: 'conv-test-0001', message: 'je suis vendeur, je veux vendre mes produits' });
  assert.equal(r.status, 200);
  const row = require('../db/database').get('SELECT role FROM users WHERE id = ?', [user.id]);
  assert.equal(row.role, 'buyer');
  assert.equal((await client.get('/api/seller/products')).status, 403);
});

test('conversation d’un compte illisible par un autre', async () => {
  const a = await registerUser(srv.base);
  const b = await registerUser(srv.base);
  await a.client.post('/api/chat', { conversationId: 'conv-privee-0001', message: 'bonjour' });
  assert.equal((await a.client.get('/api/chat/conv-privee-0001')).status, 200);
  assert.equal((await b.client.get('/api/chat/conv-privee-0001')).status, 404);
  assert.equal((await new Client(srv.base).get('/api/chat/conv-privee-0001')).status, 404);
});
