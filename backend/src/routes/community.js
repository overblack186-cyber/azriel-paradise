// Vendeurs publics (recherche, page boutique) et messagerie interne.
// - Lecture publique : seuls les vendeurs actifs, approuves, boutique ouverte.
// - Messagerie : connexion obligatoire ; chaque requete verifie que l'utilisateur
//   participe a la conversation (sinon 404, sans reveler son existence).
import { Hono } from 'hono';
import { v, validate, parseId, parseUuid } from '../lib/validate.js';
import { badRequest, notFound, readJson } from '../lib/http.js';
import { requireAuth, rateLimit } from '../middleware.js';
import { publicProducts, publicProduct } from '../repos.js';
import { notify } from '../services/audit.js';

const PUBLIC_SELLER = `s.role in ('seller', 'admin') and s.seller_status = 'approved' and s.status = 'active' and not s.shop_closed`;
const like = (q) => `%${q.replace(/[%_\\]/g, m => '\\' + m)}%`;

const toPublicSeller = (s) => ({
  id: s.id, username: s.username, shopName: s.shop_name || s.username, description: s.shop_description || null,
  logoUrl: s.shop_logo_url || null, verified: !!s.shop_verified, productCount: Number(s.product_count || 0), since: s.created_at
});

async function publicSeller(db, id) {
  const [s] = await db.query(
    `select s.*, (select count(*) from products p where p.seller_id = s.id and p.status = 'active') as product_count
       from profiles s where s.id = $1 and ${PUBLIC_SELLER}`, [id]);
  return s || null;
}

// ------------------------------------------------------------------ Vendeurs
export const sellers = new Hono();

sellers.get('/', async (c) => {
  const q = (c.req.query('q') || '').trim().slice(0, 100);
  const params = [];
  let where = PUBLIC_SELLER;
  if (q) {
    params.push(like(q));
    where += ` and (s.shop_name ilike $1 or s.username ilike $1 or s.shop_description ilike $1)`;
  }
  const rows = await c.get('db').query(
    `select s.*, (select count(*) from products p where p.seller_id = s.id and p.status = 'active') as product_count
       from profiles s where ${where}
      order by s.shop_verified desc, product_count desc, lower(coalesce(s.shop_name, s.username)) limit 50`, params);
  return c.json({ ok: true, sellers: rows.map(toPublicSeller) });
});

sellers.get('/:id', async (c) => {
  const db = c.get('db');
  const s = await publicSeller(db, parseUuid(c.req.param('id')));
  if (!s) throw notFound('Boutique introuvable.');
  return c.json({ ok: true, seller: toPublicSeller(s), products: await publicProducts(db, ' and p.seller_id = $1', [s.id]) });
});

// ---------------------------------------------------------------- Messagerie
// Deux sortes de conversations :
// - 'shop'    : acheteur <-> vendeur ;
// - 'support' : un utilisateur <-> l'equipe Azriel Paradise (tous les administrateurs).
// Les administrateurs peuvent LIRE toutes les conversations (moderation, signalements),
// mais n'ecrivent que dans les conversations 'support'.
export const TEAM_NAME = 'Équipe Azriel Paradise';
export const messages = new Hono();
messages.use('*', requireAuth);
export const sending = rateLimit({ windowMs: 600_000, max: 40, key: (c) => `u${c.get('user').id}` });
export const bodySchema = { body: v.string({ min: 1, max: 2000 }) };

async function ownConversation(c) {
  const [conv] = await c.get('db').query(
    'select * from conversations where id = $1 and (buyer_id = $2 or seller_id = $2)', [parseId(c.req.param('id')), c.get('user').id]);
  if (!conv) throw notFound('Conversation introuvable.');
  return conv;
}

/** Ajoute un message ; `asTeam` = un administrateur repond au nom de l'equipe (conversation support). */
export async function addMessage(c, conv, text, { asTeam = false } = {}) {
  const db = c.get('db');
  const me = c.get('user');
  const [m] = await db.query('insert into messages (conversation_id, sender_id, body) values ($1, $2, $3) returning id, sender_id, body, created_at',
    [conv.id, me.id, text]);
  const fromBuyerSide = !asTeam && conv.buyer_id === me.id;
  await db.query(`update conversations set last_message_at = now(), ${fromBuyerSide ? 'buyer_read_at' : 'seller_read_at'} = now() where id = $1`, [conv.id]);
  // Destinataires : l'autre participant, ou tous les administrateurs pour le support.
  let to;
  if (conv.kind === 'support') to = fromBuyerSide ? (await db.query("select id from profiles where role = 'admin' and status = 'active'")).map(r => r.id) : [conv.buyer_id];
  else to = [fromBuyerSide ? conv.seller_id : conv.buyer_id];
  const sender = asTeam ? TEAM_NAME : (conv.kind === 'shop' && conv.seller_id === me.id ? (me.shop_name || me.username) : me.username);
  const link = conv.kind === 'support' && fromBuyerSide ? `#/admin?tab=messages&c=${conv.id}` : `#/messages/${conv.id}`;
  for (const uid of to) {
    // Une seule notification non lue par conversation : pas d'avalanche de notifications.
    const [pending] = await db.query('select 1 from notifications where user_id = $1 and link = $2 and read_at is null', [uid, link]);
    if (!pending) await notify(db, uid, { type: 'message', title: `Nouveau message de ${sender}`, body: text.slice(0, 120), link });
  }
  return m;
}

/** Conversation support d'un utilisateur (creee au besoin). */
export async function supportConversation(db, userId) {
  await db.query("insert into conversations (kind, buyer_id) values ('support', $1) on conflict (buyer_id) where kind = 'support' do nothing", [userId]);
  const [conv] = await db.query("select * from conversations where kind = 'support' and buyer_id = $1", [userId]);
  return conv;
}

messages.get('/', async (c) => {
  const me = c.get('user').id;
  const rows = await c.get('db').query(
    `select c.id, c.kind, c.buyer_id, c.seller_id, c.last_message_at,
            s.shop_name as s_shop, s.username as s_username, s.shop_logo_url as s_logo, s.shop_verified as s_verified,
            b.username as b_username, b.avatar_url as b_avatar,
            (select body from messages m where m.conversation_id = c.id order by m.id desc limit 1) as last_body,
            (select count(*) from messages m where m.conversation_id = c.id and m.sender_id <> $1
               and m.created_at > coalesce(case when c.buyer_id = $1 then c.buyer_read_at else c.seller_read_at end, '-infinity'::timestamptz)) as unread
       from conversations c left join profiles s on s.id = c.seller_id join profiles b on b.id = c.buyer_id
      where (c.buyer_id = $1 or c.seller_id = $1) and exists (select 1 from messages m where m.conversation_id = c.id)
      order by c.last_message_at desc limit 100`, [me]);
  const conversations = rows.map(r => {
    const isBuyer = r.buyer_id === me;
    const other = r.kind === 'support' ? { id: null, name: TEAM_NAME, image: null, verified: true, team: true }
      : isBuyer ? { id: r.seller_id, name: r.s_shop || r.s_username, image: r.s_logo || null, verified: !!r.s_verified }
        : { id: r.buyer_id, name: r.b_username, image: r.b_avatar || null, verified: false };
    return { id: r.id, kind: r.kind, role: isBuyer ? 'buyer' : 'seller', lastMessageAt: r.last_message_at, lastMessage: r.last_body, unread: Number(r.unread), other };
  });
  return c.json({ ok: true, conversations, unread: conversations.reduce((n, x) => n + x.unread, 0) });
});

// Ecrire a l'equipe Azriel Paradise (signaler un probleme, poser une question).
messages.post('/support', sending, async (c) => {
  const { body } = validate(await readJson(c), bodySchema);
  if (c.get('user').role === 'admin') throw badRequest('Les administrateurs répondent depuis l’onglet Messages de l’administration.');
  const conv = await supportConversation(c.get('db'), c.get('user').id);
  const message = await addMessage(c, conv, body);
  return c.json({ ok: true, conversationId: conv.id, message }, 201);
});

// Premier message a un vendeur (ou suite de la conversation existante avec lui).
messages.post('/', sending, async (c) => {
  const db = c.get('db');
  const me = c.get('user');
  const data = validate(await readJson(c), { sellerId: v.string({ max: 40 }), productId: v.int({ min: 1, optional: true }), ...bodySchema });
  const sellerId = parseUuid(data.sellerId);
  if (sellerId === me.id) throw badRequest('Vous ne pouvez pas vous écrire à vous-même.');
  if (!(await publicSeller(db, sellerId))) throw notFound('Boutique introuvable.');
  let product = null;
  if (data.productId) {
    const p = await publicProduct(db, data.productId);
    if (p && p.seller_id === sellerId) product = p;
  }
  await db.query(
    `insert into conversations (kind, buyer_id, seller_id, product_id) values ('shop', $1, $2, $3)
     on conflict (buyer_id, seller_id) where kind = 'shop' do update set product_id = coalesce(excluded.product_id, conversations.product_id)`,
    [me.id, sellerId, product ? product.id : null]);
  const [conv] = await db.query("select * from conversations where kind = 'shop' and buyer_id = $1 and seller_id = $2", [me.id, sellerId]);
  const message = await addMessage(c, conv, product ? `[Produit : ${product.title}]\n${data.body}` : data.body);
  return c.json({ ok: true, conversationId: conv.id, message }, 201);
});

/** Fil d'une conversation, vu par un participant (`viewerId`) ou par un administrateur (`asAdmin`). */
export async function threadPayload(db, conv, viewerId, { asAdmin = false } = {}) {
  const ids = [conv.buyer_id, conv.seller_id].filter(Boolean);
  const people = await db.query('select id, username, role, shop_name, shop_logo_url, avatar_url, shop_verified from profiles where id = any($1::uuid[])', [`{${ids.join(',')}}`]);
  const byId = Object.fromEntries(people.map(p => [p.id, p]));
  const buyer = byId[conv.buyer_id];
  const seller = conv.seller_id ? byId[conv.seller_id] : null;
  const list = await db.query(
    `select m.id, m.sender_id, m.body, m.created_at, p.username as sender_username
       from messages m left join profiles p on p.id = m.sender_id where m.conversation_id = $1 order by m.id desc limit 200`, [conv.id]);
  const isBuyer = conv.buyer_id === viewerId;
  let other;
  if (conv.kind === 'support') other = asAdmin ? { id: buyer.id, name: buyer.username, image: buyer.avatar_url || null, role: buyer.role } : { id: null, name: TEAM_NAME, team: true, verified: true };
  else if (isBuyer) other = { id: seller.id, name: seller.shop_name || seller.username, image: seller.shop_logo_url || null, verified: !!seller.shop_verified, isShop: true };
  else other = { id: buyer.id, name: buyer.username, image: buyer.avatar_url || null };
  return {
    conversation: {
      id: conv.id, kind: conv.kind, role: isBuyer ? 'buyer' : 'seller', other,
      // Vue moderation : les deux participants d'une conversation boutique.
      participants: asAdmin ? { buyer: { id: buyer.id, username: buyer.username }, seller: seller ? { id: seller.id, username: seller.username, shopName: seller.shop_name } : null } : undefined
    },
    messages: list.reverse().map(m => {
      // Dans le support, un message d'administrateur est signe « Equipe Azriel Paradise ».
      const team = conv.kind === 'support' && m.sender_id !== conv.buyer_id;
      return {
        id: m.id, body: m.body, createdAt: m.created_at, team,
        mine: asAdmin ? team : m.sender_id === viewerId,
        author: team ? (asAdmin ? `${TEAM_NAME} (${m.sender_username || 'admin'})` : TEAM_NAME) : (m.sender_username || 'Compte supprimé')
      };
    })
  };
}

messages.get('/:id', async (c) => {
  const db = c.get('db');
  const me = c.get('user').id;
  const conv = await ownConversation(c);
  const payload = await threadPayload(db, conv, me);
  await db.query(`update conversations set ${conv.buyer_id === me ? 'buyer_read_at' : 'seller_read_at'} = now() where id = $1`, [conv.id]);
  await db.query('update notifications set read_at = now() where user_id = $1 and link = $2 and read_at is null', [me, `#/messages/${conv.id}`]);
  return c.json({ ok: true, ...payload });
});

messages.post('/:id', sending, async (c) => {
  const conv = await ownConversation(c);
  const { body } = validate(await readJson(c), bodySchema);
  return c.json({ ok: true, message: await addMessage(c, conv, body) }, 201);
});
