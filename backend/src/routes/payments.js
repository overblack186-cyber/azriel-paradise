// /api/payments : configuration, ouverture d'un paiement Wave, webhook Wave.
// Aucune de ces routes ne permet au navigateur de declarer une commande payee.
import { Hono } from 'hono';
import { v, validate } from '../lib/validate.js';
import { HttpError, notFound, conflict, readJson } from '../lib/http.js';
import { requireAuth } from '../middleware.js';
import * as wave from '../services/wave.js';
import { getOrder, getOrderByReference, markPaid } from '../services/orders.js';
import { siteUrl } from './auth.js';

export const payments = new Hono();

payments.get('/config', (c) => c.json({
  ok: true, mode: wave.isApiConfigured(c.env) ? 'api' : 'manual', manual: wave.isApiConfigured(c.env) ? null : wave.manualInfo(c.env)
}));

payments.post('/wave/checkout', requireAuth, async (c) => {
  const db = c.get('db');
  const { orderId } = validate(await readJson(c), { orderId: v.int({ min: 1, max: 2147483647 }) });
  const order = await getOrder(db, orderId);
  if (!order || order.user_id !== c.get('user').id) throw notFound('Commande introuvable.');
  if (order.status !== 'pending_payment') throw conflict('Cette commande n’est plus en attente de paiement.');

  if (!wave.isApiConfigured(c.env)) {
    await db.query("update orders set payment_status = 'pending', updated_at = now() where id = $1 and payment_status = 'unpaid'", [order.id]);
    return c.json({ ok: true, ...wave.manualInfo(c.env), reference: order.reference, total: order.total });
  }
  const [open] = await db.query("select checkout_url from payments where order_id = $1 and provider = 'wave' and status = 'pending' order by id desc limit 1", [order.id]);
  if (open && open.checkout_url) return c.json({ ok: true, mode: 'api', launchUrl: open.checkout_url });
  let session;
  try {
    session = await wave.createCheckout(c.env, order, {
      successUrl: `${siteUrl(c)}/#/orders/${order.id}?paiement=ok`, errorUrl: `${siteUrl(c)}/#/orders/${order.id}?paiement=erreur`
    });
  } catch (e) {
    console.error('[payments] Wave :', e.message);
    throw new HttpError(502, 'Le service de paiement Wave est momentanément indisponible. Réessayez.', 'PAYMENT_PROVIDER_ERROR');
  }
  await db.query("insert into payments (order_id, provider, provider_ref, amount, status, checkout_url) values ($1, 'wave', $2, $3, 'pending', $4)",
    [order.id, session.id, order.total, session.launchUrl]);
  await db.query("update orders set payment_status = 'pending', updated_at = now() where id = $1", [order.id]);
  return c.json({ ok: true, mode: 'api', launchUrl: session.launchUrl });
});

payments.post('/wave/webhook', async (c) => {
  const db = c.get('db');
  const raw = await c.req.text();
  if (!wave.verifyWebhookSignature(raw, c.req.header('Wave-Signature'), c.env.WAVE_WEBHOOK_SECRET)) {
    return c.json({ ok: false, error: 'Signature invalide.' }, 401);
  }
  let event;
  try { event = JSON.parse(raw); } catch { return c.json({ ok: false, error: 'JSON invalide.' }, 400); }
  const data = event.data || {};
  const type = event.type || '';
  const order = data.client_reference ? await getOrderByReference(db, String(data.client_reference)) : null;
  if (!order) return c.json({ ok: true, ignored: 'commande inconnue' });
  const summary = JSON.stringify({ type, id: data.id, payment_status: data.payment_status, amount: data.amount }).slice(0, 500);
  await db.query('update payments set last_event = $1, updated_at = now() where provider_ref = $2', [summary, data.id || '']);
  try {
    if (type === 'checkout.session.completed' && data.payment_status === 'succeeded') {
      if (data.currency && data.currency !== 'XOF') return c.json({ ok: true, ignored: 'devise inattendue' });
      await markPaid(db, order.id, { provider: 'wave', providerRef: data.id || null, amount: Number(data.amount), source: 'webhook', note: 'Paiement Wave confirmé (webhook signé)' });
    } else if (type === 'checkout.session.payment_failed' || data.payment_status === 'failed') {
      await db.query("update payments set status = 'failed', updated_at = now() where provider_ref = $1", [data.id || '']);
      await db.query("update orders set payment_status = 'failed', updated_at = now() where id = $1 and payment_status <> 'paid'", [order.id]);
    }
  } catch (e) {
    // Incoherence (montant, commande annulee...) : accuse de reception pour eviter les renvois en boucle.
    console.error(`[payments] webhook non applique a ${order.reference} :`, e.message);
    return c.json({ ok: true, applied: false, reason: e.message });
  }
  return c.json({ ok: true });
});
