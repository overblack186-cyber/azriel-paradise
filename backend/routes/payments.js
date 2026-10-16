/**
 * routes/payments.js
 * ----------------------------------------------------------------------------
 *   GET  /api/payments/config                 -> mode actif (api | manual) + infos publiques
 *   POST /api/payments/wave/checkout { orderId }  (proprietaire de la commande)
 *        - mode API    : cree une session Wave Checkout, renvoie launchUrl
 *        - mode manuel : renvoie le lien marchand Wave + numero WhatsApp ;
 *                        la commande reste en attente jusqu'a confirmation admin
 *   POST /api/payments/wave/webhook           -> appele par Wave (signature verifiee)
 *
 * IMPORTANT : aucune de ces routes ne permet au navigateur de declarer une
 * commande payee. Le statut "payee" vient uniquement du webhook signe ou de
 * la confirmation manuelle d'un administrateur (routes/admin.js).
 * ----------------------------------------------------------------------------
 */

const express = require('express');
const router = express.Router();

const db = require('../db/database');
const wave = require('../services/wave');
const orderService = require('../services/orderService');
const { requireAuth } = require('../middleware/auth');
const { v, validate } = require('../lib/validate');
const { asyncHandler, notFound, conflict, HttpError } = require('../lib/http');

router.get('/config', (req, res) => {
  res.json({
    ok: true,
    mode: wave.isApiConfigured() ? 'api' : 'manual',
    manual: wave.isApiConfigured() ? null : wave.manualInfo()
  });
});

router.post('/wave/checkout', requireAuth, asyncHandler(async (req, res) => {
  const { orderId } = validate(req.body, { orderId: v.int({ min: 1 }) });
  const order = orderService.getOrder(orderId);
  if (!order || order.user_id !== req.user.id) throw notFound('Commande introuvable.');
  if (order.status !== 'pending_payment') throw conflict('Cette commande n’est plus en attente de paiement.');

  if (!wave.isApiConfigured()) {
    db.run("UPDATE orders SET payment_status = 'pending', updated_at = datetime('now') WHERE id = ? AND payment_status = 'unpaid'", [order.id]);
    return res.json({ ok: true, ...wave.manualInfo(), reference: order.reference, total: order.total });
  }

  // Reutilise une session Wave deja ouverte pour cette commande.
  const open = db.get("SELECT * FROM payments WHERE order_id = ? AND provider = 'wave' AND status = 'pending' ORDER BY id DESC LIMIT 1", [order.id]);
  if (open && open.checkout_url) return res.json({ ok: true, mode: 'api', launchUrl: open.checkout_url });

  const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  let session;
  try {
    session = await wave.createCheckout(order, {
      successUrl: `${base}/#/orders/${order.id}?paiement=ok`,
      errorUrl: `${base}/#/orders/${order.id}?paiement=erreur`
    });
  } catch (e) {
    console.error('[payments] Wave checkout :', e.message);
    throw new HttpError(502, 'Le service de paiement Wave est momentanément indisponible. Réessayez.', 'PAYMENT_PROVIDER_ERROR');
  }
  db.run(
    "INSERT INTO payments (order_id, provider, provider_ref, amount, status, checkout_url) VALUES (?, 'wave', ?, ?, 'pending', ?)",
    [order.id, session.id, order.total, session.launchUrl]
  );
  db.run("UPDATE orders SET payment_status = 'pending', updated_at = datetime('now') WHERE id = ?", [order.id]);
  res.json({ ok: true, mode: 'api', launchUrl: session.launchUrl });
}));

/**
 * Webhook Wave. Monte dans server.js AVANT express.json() avec express.raw(),
 * car la signature porte sur le corps brut exact.
 */
function webhookHandler(req, res) {
  const raw = req.body;
  if (!wave.verifyWebhookSignature(raw, req.get('Wave-Signature'))) {
    return res.status(401).json({ ok: false, error: 'Signature invalide.' });
  }
  let event;
  try { event = JSON.parse(raw.toString('utf8')); } catch {
    return res.status(400).json({ ok: false, error: 'JSON invalide.' });
  }
  const data = event.data || {};
  const type = event.type || '';
  const reference = data.client_reference;
  const order = reference ? orderService.getOrderByReference(reference) : null;
  if (!order) return res.json({ ok: true, ignored: 'commande inconnue' });

  const summary = JSON.stringify({ type, id: data.id, payment_status: data.payment_status, amount: data.amount }).slice(0, 500);
  db.run("UPDATE payments SET last_event = ?, updated_at = datetime('now') WHERE provider_ref = ?", [summary, data.id || '']);

  try {
    if (type === 'checkout.session.completed' && data.payment_status === 'succeeded') {
      if (data.currency && data.currency !== 'XOF') return res.json({ ok: true, ignored: 'devise inattendue' });
      orderService.markPaid(order.id, {
        provider: 'wave', providerRef: data.id || null, amount: Number(data.amount), source: 'webhook',
        note: 'Paiement Wave confirmé (webhook signé)'
      });
    } else if (type === 'checkout.session.payment_failed' || data.payment_status === 'failed') {
      db.run("UPDATE payments SET status = 'failed', updated_at = datetime('now') WHERE provider_ref = ?", [data.id || '']);
      db.run("UPDATE orders SET payment_status = 'failed', updated_at = datetime('now') WHERE id = ? AND payment_status != 'paid'", [order.id]);
    }
  } catch (e) {
    // Incoherence (montant different, commande annulee...) : on accuse reception
    // pour eviter les renvois en boucle, et on laisse une trace pour l'admin.
    console.error(`[payments] Webhook Wave non applique a ${reference} :`, e.message);
    return res.json({ ok: true, applied: false, reason: e.message });
  }
  res.json({ ok: true });
}

module.exports = { router, webhookHandler };
