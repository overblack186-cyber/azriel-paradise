// Integration Wave (paiement mobile, XOF).
//
// 1. API Wave Checkout (recommande) — actif si WAVE_API_KEY est defini :
//    createCheckout() ouvre une session de paiement ; Wave confirme ensuite au
//    serveur par webhook signe (en-tete "Wave-Signature: t=<horodatage>,v1=<hmac>",
//    HMAC-SHA256 de "<horodatage><corps brut>" avec WAVE_WEBHOOK_SECRET).
//    SEUL un webhook dont la signature est valide peut marquer une commande payee.
//    A verifier lors de l'activation dans la documentation de votre compte Wave
//    Business (https://docs.wave.com/checkout) : format exact des en-tetes et evenements.
//
// 2. Mode manuel (par defaut, aucune cle) : lien marchand Wave + preuve WhatsApp.
//    La commande reste "En attente de paiement" jusqu'a ce qu'un administrateur
//    verifie le paiement dans Wave Business et le confirme. Le navigateur ne peut
//    jamais declarer une commande payee.
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOLERANCE_SECONDS = 5 * 60;

export const isApiConfigured = (env) => !!env.WAVE_API_KEY;

export const manualInfo = (env) => ({
  mode: 'manual',
  payUrl: env.WAVE_MERCHANT_LINK || null,
  whatsappNumber: env.WHATSAPP_NUMBER || '2250173176867'
});

export async function createCheckout(env, order, { successUrl, errorUrl }) {
  const res = await fetch(`${env.WAVE_API_BASE || 'https://api.wave.com'}/v1/checkout/sessions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.WAVE_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `order-${order.reference}` },
    body: JSON.stringify({ amount: String(order.total), currency: 'XOF', client_reference: order.reference, success_url: successUrl, error_url: errorUrl })
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Wave a refusé la création du paiement : ${body.code || ''} ${body.message || res.status}`.trim());
  return { id: body.id, launchUrl: body.wave_launch_url };
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function verifyWebhookSignature(rawBody, header, secret) {
  if (!secret || !header || !rawBody) return false;
  const parts = String(header).split(',').map(s => s.trim());
  const timestamp = (parts.find(p => p.startsWith('t=')) || '').slice(2);
  const signatures = parts.filter(p => p.startsWith('v1=')).map(p => p.slice(3));
  if (!timestamp || !signatures.length) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;
  const expected = createHmac('sha256', secret).update(timestamp + rawBody).digest('hex');
  return signatures.some(sig => safeEqual(sig, expected));
}
