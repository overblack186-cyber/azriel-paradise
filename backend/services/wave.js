/**
 * services/wave.js
 * ----------------------------------------------------------------------------
 * Integration Wave (paiement mobile, Cote d'Ivoire / XOF).
 *
 * DEUX MODES, selon la configuration :
 *
 * 1. API Wave Checkout (recommande) - actif si WAVE_API_KEY est defini.
 *    - createCheckout() appelle POST https://api.wave.com/v1/checkout/sessions
 *      et renvoie l'URL de paiement Wave (wave_launch_url).
 *    - Wave notifie ensuite le serveur par webhook (POST /api/payments/wave/webhook).
 *      La signature (en-tete "Wave-Signature: t=<horodatage>,v1=<hmac>") est
 *      verifiee avec WAVE_WEBHOOK_SECRET (HMAC-SHA256 de "<horodatage><corps brut>").
 *    - SEUL un webhook dont la signature est valide peut marquer une commande payee.
 *    A verifier lors de l'activation : le format exact des en-tetes et des
 *    evenements dans la documentation de votre compte marchand Wave Business
 *    (https://docs.wave.com/checkout).
 *
 * 2. Mode manuel (par defaut, aucune cle requise) - reprend le fonctionnement
 *    de l'ancienne page : lien marchand Wave (WAVE_MERCHANT_LINK) + envoi de la
 *    preuve sur WhatsApp. La commande reste "En attente de paiement" jusqu'a
 *    ce qu'un administrateur verifie le paiement dans son compte Wave et le
 *    confirme depuis l'administration. Le navigateur ne peut jamais declarer
 *    une commande payee.
 * ----------------------------------------------------------------------------
 */

const crypto = require('crypto');
const { safeEqual } = require('../lib/security');

const API_BASE = process.env.WAVE_API_BASE || 'https://api.wave.com';
const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

function isApiConfigured() {
  return !!process.env.WAVE_API_KEY;
}

function manualInfo() {
  return {
    mode: 'manual',
    payUrl: process.env.WAVE_MERCHANT_LINK || null,
    whatsappNumber: process.env.WHATSAPP_NUMBER || null
  };
}

async function createCheckout(order, { successUrl, errorUrl }) {
  const res = await fetch(`${API_BASE}/v1/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.WAVE_API_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `order-${order.reference}`
    },
    body: JSON.stringify({
      amount: String(order.total),
      currency: 'XOF',
      client_reference: order.reference,
      success_url: successUrl,
      error_url: errorUrl
    }),
    signal: AbortSignal.timeout(15000)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Ne jamais journaliser la cle API ; le message d'erreur Wave suffit.
    const msg = body && (body.message || body.code) ? `${body.code || ''} ${body.message || ''}`.trim() : `HTTP ${res.status}`;
    throw new Error(`Wave a refusé la création du paiement : ${msg}`);
  }
  return { id: body.id, launchUrl: body.wave_launch_url, raw: body };
}

/**
 * Verifie l'en-tete Wave-Signature. Retourne true si au moins une signature
 * v1 correspond et que l'horodatage est recent (protection contre le rejeu).
 */
function verifyWebhookSignature(rawBody, header, secret = process.env.WAVE_WEBHOOK_SECRET) {
  if (!secret || !header || !rawBody) return false;
  const parts = String(header).split(',').map(s => s.trim());
  const timestamp = (parts.find(p => p.startsWith('t=')) || '').slice(2);
  const signatures = parts.filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac('sha256', secret).update(timestamp + rawBody.toString('utf8')).digest('hex');
  return signatures.some(sig => safeEqual(sig, expected));
}

module.exports = { isApiConfigured, manualInfo, createCheckout, verifyWebhookSignature };
