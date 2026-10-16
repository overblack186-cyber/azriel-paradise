// Cycle de vie des commandes (PostgreSQL, transactions).
// Creation : anti-doublon (cle d'idempotence), panier lu cote serveur, prix
// relus en base, stock verifie et decremente de facon conditionnelle
// (UPDATE ... WHERE stock >= qte), frais de livraison calcules par le serveur.
// Transitions : pending_payment -> paid (confirmation de paiement uniquement) | cancelled
//               paid -> processing | cancelled ; processing -> shipped | cancelled ; shipped -> delivered
import { computeShipping, ShippingError } from './shipping.js';
import { notify } from './audit.js';
import { HttpError, badRequest, conflict, notFound } from '../lib/http.js';

export const STATUS_LABELS = {
  pending_payment: 'En attente de paiement', paid: 'Payée', processing: 'En préparation',
  shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée'
};
export const TRANSITIONS = {
  pending_payment: ['paid', 'cancelled'], paid: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'],
  shipped: ['delivered'], delivered: [], cancelled: []
};

function reference() {
  const d = new Date();
  const date = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rnd = [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `AP-${date}-${rnd}`;
}

export async function cartLines(db, userId) {
  return db.query(
    `select c.product_id, c.quantity, p.title, p.price, p.old_price, p.image_url, p.stock, p.status,
            p.subcategory, p.weight, p.length, p.width, p.height, p.seller_id
     from cart_items c join products p on p.id = c.product_id where c.user_id = $1 order by c.added_at`,
    [userId]
  );
}

export async function getOrder(db, orderId) {
  const [order] = await db.query('select * from orders where id = $1', [orderId]);
  if (!order) return null;
  order.items = await db.query('select * from order_items where order_id = $1 order by id', [orderId]);
  order.history = await db.query(
    `select h.from_status, h.to_status, h.source, h.note, h.created_at, u.username as changed_by_username
     from order_status_history h left join profiles u on u.id = h.changed_by where h.order_id = $1 order by h.id`,
    [orderId]
  );
  order.status_label = STATUS_LABELS[order.status];
  return order;
}

export async function getOrderByReference(db, ref) {
  const [r] = await db.query('select id from orders where reference = $1', [ref]);
  return r ? getOrder(db, r.id) : null;
}

export async function listForUser(db, userId) {
  const rows = await db.query(
    `select o.*, (select count(*)::int from order_items i where i.order_id = o.id) as item_count
     from orders o where o.user_id = $1 order by o.id desc`, [userId]
  );
  return rows.map(o => ({ ...o, status_label: STATUS_LABELS[o.status] }));
}

/** Commandes contenant des articles du vendeur ; seules SES lignes sont renvoyees. */
export async function listForSeller(db, sellerId) {
  const orders = await db.query(
    `select distinct o.id, o.reference, o.status, o.payment_status, o.delivery_mode, o.customer_name,
            o.customer_phone, o.delivery_address, o.created_at
     from orders o join order_items i on i.order_id = o.id where i.seller_id = $1 order by o.id desc`, [sellerId]
  );
  const out = [];
  for (const o of orders) {
    const items = await db.query('select product_id, title, unit_price, quantity from order_items where order_id = $1 and seller_id = $2', [o.id, sellerId]);
    const paid = o.payment_status === 'paid';
    out.push({
      ...o,
      customer_name: paid ? o.customer_name : null, customer_phone: paid ? o.customer_phone : null,
      delivery_address: paid ? o.delivery_address : null, status_label: STATUS_LABELS[o.status], items,
      seller_total: items.reduce((s, it) => s + it.unit_price * it.quantity, 0)
    });
  }
  return out;
}

const like = (q) => `%${q.replace(/[%_\\]/g, m => '\\' + m)}%`;

export async function adminList(db, { status, q = '', limit = 50, offset = 0 } = {}) {
  const where = ['true'];
  const params = [];
  if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
  if (q) {
    params.push(like(q));
    const n = params.length;
    where.push(`(o.reference ilike $${n} or o.customer_name ilike $${n} or o.customer_phone ilike $${n} or u.username ilike $${n})`);
  }
  const base = `from orders o left join profiles u on u.id = o.user_id where ${where.join(' and ')}`;
  const [{ total }] = await db.query(`select count(*)::int as total ${base}`, params);
  const rows = await db.query(
    `select o.*, u.username, (select count(*)::int from order_items i where i.order_id = o.id) as item_count
     ${base} order by o.id desc limit $${params.length + 1} offset $${params.length + 2}`,
    [...params, limit, offset]
  );
  return { total, orders: rows.map(o => ({ ...o, status_label: STATUS_LABELS[o.status] })) };
}

export async function quote(db, userId, deliveryMode) {
  const lines = await cartLines(db, userId);
  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  let shipping = null;
  let shippingError = null;
  if (deliveryMode && lines.length) {
    try { shipping = computeShipping(lines, deliveryMode).fee; } catch (e) {
      if (e instanceof ShippingError) shippingError = e.message; else throw e;
    }
  }
  return { subtotal, shippingFee: shipping, shippingError, total: shipping === null ? null : subtotal + shipping };
}

export async function createFromCart(db, user, { deliveryMode, customerName, customerPhone, deliveryAddress, notes, idempotencyKey }) {
  return db.tx(async (tx) => {
    // Verrou par utilisateur : deux envois simultanes de la meme commande sont serialises.
    await tx.query('select id from profiles where id = $1 for update', [user.id]);
    if (idempotencyKey) {
      const [existing] = await tx.query('select id from orders where user_id = $1 and idempotency_key = $2', [user.id, idempotencyKey]);
      if (existing) return { order: await getOrder(tx, existing.id), duplicate: true };
    }
    const lines = await cartLines(tx, user.id);
    if (!lines.length) throw badRequest('Votre panier est vide.');
    const problems = [];
    for (const l of lines) {
      if (l.status !== 'active') problems.push(`« ${l.title} » n’est plus disponible.`);
      else if (l.stock < l.quantity) problems.push(`Stock insuffisant pour « ${l.title} » (${l.stock} disponible(s)).`);
      if (l.seller_id && l.seller_id === user.id) problems.push(`Vous ne pouvez pas acheter votre propre produit « ${l.title} ».`);
    }
    if (problems.length) throw new HttpError(409, problems.join(' '), 'CART_INVALID');

    let shipping;
    try { shipping = computeShipping(lines, deliveryMode); } catch (e) {
      if (e instanceof ShippingError) throw badRequest(e.message, { deliveryMode: e.message });
      throw e;
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const total = subtotal + shipping.fee;

    for (const l of lines) {
      const r = await tx.query(
        `update products set stock = stock - $1, updated_at = now() where id = $2 and stock >= $1 and status = 'active' returning id`,
        [l.quantity, l.product_id]
      );
      if (r.length !== 1) throw conflict(`Stock insuffisant pour « ${l.title} ».`, 'OUT_OF_STOCK');
    }
    const ref = reference();
    const [ins] = await tx.query(
      `insert into orders (reference, user_id, delivery_mode, subtotal, shipping_fee, total, customer_name, customer_phone,
         delivery_address, notes, idempotency_key) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
      [ref, user.id, deliveryMode, subtotal, shipping.fee, total, customerName, customerPhone, deliveryAddress || null, notes || null, idempotencyKey || null]
    );
    for (const l of lines) {
      await tx.query(
        `insert into order_items (order_id, product_id, seller_id, title, image_url, unit_price, quantity, subcategory)
         values ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [ins.id, l.product_id, l.seller_id, l.title, l.image_url, l.price, l.quantity, l.subcategory]
      );
    }
    await tx.query(
      `insert into order_status_history (order_id, to_status, changed_by, source, note) values ($1, 'pending_payment', $2, 'buyer', 'Commande créée')`,
      [ins.id, user.id]
    );
    await tx.query('delete from cart_items where user_id = $1', [user.id]);
    await notify(tx, user.id, { type: 'order_created', title: `Commande ${ref} enregistrée`, body: `Total : ${total.toLocaleString('fr-FR')} FCFA. En attente de paiement.`, link: `#/orders/${ins.id}` });
    return { order: await getOrder(tx, ins.id), duplicate: false };
  });
}

async function applyStatus(tx, order, toStatus, { by, source, note }) {
  if (!TRANSITIONS[order.status] || !TRANSITIONS[order.status].includes(toStatus)) {
    throw conflict(`Transition impossible : « ${STATUS_LABELS[order.status]} » → « ${STATUS_LABELS[toStatus] || toStatus} ».`, 'INVALID_TRANSITION');
  }
  if (toStatus === 'paid' && !['webhook', 'admin_payment'].includes(source)) {
    throw conflict('Le paiement doit être confirmé par le prestataire ou par un administrateur.', 'PAYMENT_REQUIRED');
  }
  if (toStatus === 'cancelled') {
    const items = await tx.query('select product_id, quantity from order_items where order_id = $1 and product_id is not null', [order.id]);
    for (const it of items) await tx.query('update products set stock = stock + $1, updated_at = now() where id = $2', [it.quantity, it.product_id]);
  }
  if (toStatus === 'paid') {
    await tx.query("update orders set status = 'paid', payment_status = 'paid', paid_at = now(), updated_at = now() where id = $1", [order.id]);
    const sellers = await tx.query(
      'select seller_id, sum(unit_price * quantity)::float8 as amount, sum(quantity)::int as qty from order_items where order_id = $1 and seller_id is not null group by seller_id',
      [order.id]
    );
    for (const s of sellers) {
      await notify(tx, s.seller_id, { type: 'seller_sale', title: `Nouvelle vente payée (${order.reference})`, body: `${s.qty} article(s) – ${s.amount.toLocaleString('fr-FR')} FCFA`, link: '#/seller' });
    }
  } else {
    await tx.query('update orders set status = $1, updated_at = now() where id = $2', [toStatus, order.id]);
  }
  await tx.query(
    'insert into order_status_history (order_id, from_status, to_status, changed_by, source, note) values ($1, $2, $3, $4, $5, $6)',
    [order.id, order.status, toStatus, by, source === 'admin_payment' ? 'admin' : source, note]
  );
  await notify(tx, order.user_id, { type: 'order_status', title: `Commande ${order.reference} : ${STATUS_LABELS[toStatus]}`, body: note || null, link: `#/orders/${order.id}` });
}

export async function changeStatus(db, orderId, toStatus, { by = null, source = 'admin', note = null } = {}) {
  return db.tx(async (tx) => {
    const [order] = await tx.query('select * from orders where id = $1 for update', [orderId]);
    if (!order) throw notFound('Commande introuvable.');
    await applyStatus(tx, order, toStatus, { by, source, note });
    return getOrder(tx, orderId);
  });
}

/** Enregistre un paiement confirme (webhook signe ou admin). Idempotent. */
export async function markPaid(db, orderId, { provider, providerRef = null, amount, by = null, source = 'webhook', note = null }) {
  return db.tx(async (tx) => {
    const [order] = await tx.query('select * from orders where id = $1 for update', [orderId]);
    if (!order) throw notFound('Commande introuvable.');
    if (order.payment_status === 'paid') return { order: await getOrder(tx, orderId), alreadyPaid: true };
    if (order.status !== 'pending_payment') throw conflict(`Commande « ${STATUS_LABELS[order.status]} » : paiement non applicable.`, 'INVALID_TRANSITION');
    if (Number(amount) !== Number(order.total)) throw conflict(`Montant reçu (${amount}) différent du total de la commande (${order.total}).`, 'AMOUNT_MISMATCH');
    const [existing] = providerRef ? await tx.query('select id from payments where provider_ref = $1', [providerRef]) : [];
    if (existing) {
      await tx.query("update payments set status = 'succeeded', confirmed_by = $1, updated_at = now() where id = $2", [by, existing.id]);
    } else {
      await tx.query("insert into payments (order_id, provider, provider_ref, amount, status, confirmed_by) values ($1, $2, $3, $4, 'succeeded', $5)",
        [orderId, provider, providerRef, amount, by]);
    }
    await applyStatus(tx, order, 'paid', { by, source: source === 'admin' ? 'admin_payment' : 'webhook', note });
    return { order: await getOrder(tx, orderId), alreadyPaid: false };
  });
}
