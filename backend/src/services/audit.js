// Journal administratif, notifications internes, historique de connexion et
// alertes de securite. Aucun mot de passe ni jeton n'est jamais journalise.

export const clientIp = (c) => c.req.header('x-nf-client-connection-ip') || c.req.header('x-forwarded-for')?.split(',')[0].trim() || null;
const ua = (c) => (c.req.header('user-agent') || '').slice(0, 300) || null;

export async function logAdmin(c, action, targetType = null, targetId = null, details = null) {
  const db = c.get('db');
  await db.query(
    'insert into admin_logs (admin_id, action, target_type, target_id, details, ip) values ($1, $2, $3, $4, $5::jsonb, $6)',
    [c.get('user')?.id || null, action, targetType, targetId === null ? null : String(targetId),
      details ? JSON.stringify(details).slice(0, 2000) : null, clientIp(c)]
  );
}

export async function listAdminLogs(db, { limit = 100, offset = 0, targetType, targetId } = {}) {
  const where = ['true'];
  const params = [];
  if (targetType) { params.push(targetType); where.push(`l.target_type = $${params.length}`); }
  if (targetId) { params.push(String(targetId)); where.push(`l.target_id = $${params.length}`); }
  params.push(limit, offset);
  return db.query(
    `select l.*, p.username as admin_username from admin_logs l left join profiles p on p.id = l.admin_id
     where ${where.join(' and ')} order by l.id desc limit $${params.length - 1} offset $${params.length}`,
    params
  );
}

// Type de notification -> preference permettant de la desactiver.
// Les types absents (security, seller, product, support) sont essentiels : toujours envoyes.
const PREF_FOR_TYPE = {
  order_created: 'notif_orders', order_status: 'notif_orders', seller_sale: 'notif_seller',
  favorite_price: 'notif_favorites', favorite_stock: 'notif_favorites'
};

export async function notify(db, userId, { type, title, body = null, link = null }) {
  if (!userId) return;
  const pref = PREF_FOR_TYPE[type];
  if (pref) {
    const [p] = await db.query(`select ${pref} as on_ from user_preferences where user_id = $1`, [userId]);
    if (p && !p.on_) return;
  }
  await db.query('insert into notifications (user_id, type, title, body, link) values ($1, $2, $3, $4, $5)', [userId, type, title, body, link]);
}

/** Previent les utilisateurs ayant ce produit en favori d'une baisse de prix ou d'un retour en stock. */
export async function notifyFavoriteWatchers(db, before, after) {
  if (!before || !after || after.status !== 'active') return;
  const priceDrop = after.price < before.price;
  const backInStock = before.stock === 0 && after.stock > 0;
  if (!priceDrop && !backInStock) return;
  const watchers = await db.query('select user_id from favorites where product_id = $1', [after.id]);
  for (const { user_id } of watchers) {
    if (priceDrop) {
      await notify(db, user_id, { type: 'favorite_price', title: `Baisse de prix : ${after.title}`,
        body: `${before.price.toLocaleString('fr-FR')} → ${after.price.toLocaleString('fr-FR')} FCFA`, link: `#/product/${after.id}` });
    } else {
      await notify(db, user_id, { type: 'favorite_stock', title: `De retour en stock : ${after.title}`, link: `#/product/${after.id}` });
    }
  }
}

// ---------------------------------------------------------- Securite du compte
export async function recordLogin(c, userId, success, reason = null) {
  const db = c.get('db');
  await db.query('insert into login_events (user_id, success, reason, ip, user_agent) values ($1, $2, $3, $4, $5)',
    [userId, success, reason, clientIp(c), ua(c)]);
  await db.query(
    `delete from login_events where user_id = $1 and id not in (select id from login_events where user_id = $1 order by id desc limit 50)`,
    [userId]
  );
}

export const securityAlert = (db, userId, title, body = null) =>
  notify(db, userId, { type: 'security', title, body, link: '#/settings/security' });

/** Trace la connexion reussie et alerte si ce navigateur n'a jamais ete vu sur ce compte. */
export async function onSuccessfulLogin(c, userId) {
  const db = c.get('db');
  const agent = ua(c);
  const [seen] = await db.query('select 1 from login_events where user_id = $1 and success and user_agent is not distinct from $2 limit 1', [userId, agent]);
  const [any] = await db.query('select 1 from login_events where user_id = $1 and success limit 1', [userId]);
  await recordLogin(c, userId, true);
  if (!seen && any) {
    await securityAlert(db, userId, 'Nouvelle connexion à votre compte',
      `Appareil : ${agent || 'inconnu'}. Si ce n’était pas vous, changez votre mot de passe et déconnectez les autres appareils.`);
  }
}
