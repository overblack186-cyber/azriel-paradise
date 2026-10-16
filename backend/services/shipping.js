/**
 * services/shipping.js
 * ----------------------------------------------------------------------------
 * Calcul des frais de livraison, desormais fait COTE SERVEUR (l'ancienne page
 * le faisait dans le navigateur, ce qui permettait de le falsifier).
 *
 * Bareme repris de l'ancienne page (index-legacy.html) :
 *   Avion Premium     : 25 000 F/kg   | telephone 50 000 F | ordinateur 100 000 F
 *   Avion Economique  : 20 000 F/kg   | telephones et ordinateurs INTERDITS
 *   Bateau Economique : 230 000 F/CBM jusqu'a 0,9 CBM, 220 000 F/CBM au-dela,
 *                       minimum 23 000 F | telephone 30 000 F | ordinateur 40 000 F
 *   Bateau Premium    : 240 000 F/CBM, minimum 30 000 F
 *                       | telephone 35 000 F | ordinateur 45 000 F
 *
 * Correction par rapport a l'ancien calcul : le minimum "bateau" s'appliquait
 * une fois PAR ARTICLE ; il s'applique maintenant une fois au volume total
 * des articles ordinaires, comme l'indique le libelle "min 23 000 F".
 * Les telephones et ordinateurs sont factures au forfait, par unite.
 * ----------------------------------------------------------------------------
 */

const MODES = {
  'avion-premium': {
    label: 'Avion Premium (Express) – 3 à 7 jours', perKg: 25000, phone: 50000, computer: 100000
  },
  'avion-economique': {
    label: 'Avion Économique – 10 à 30 jours', perKg: 20000, forbidsDevices: true
  },
  'bateau-economique': {
    label: 'Bateau Économique – 45 à 60 jours', perCbm: (vol) => (vol <= 0.9 ? 230000 : 220000), min: 23000, phone: 30000, computer: 40000
  },
  'bateau-premium': {
    label: 'Bateau Premium – 30 à 45 jours', perCbm: () => 240000, min: 30000, phone: 35000, computer: 45000
  }
};

class ShippingError extends Error {}

/**
 * @param items [{ subcategory, weight (kg), length, width, height (cm), quantity }]
 * @returns { fee, label }
 */
function computeShipping(items, mode) {
  const cfg = MODES[mode];
  if (!cfg) throw new ShippingError('Mode de livraison inconnu.');

  let fee = 0;
  let ordinaryWeight = 0;
  let ordinaryVolume = 0;

  for (const it of items) {
    const qty = it.quantity || 1;
    const sub = it.subcategory || 'ordinary';
    if (sub === 'phone' || sub === 'computer') {
      if (cfg.forbidsDevices) {
        throw new ShippingError('Le mode Avion Économique n’accepte pas les téléphones ni les ordinateurs.');
      }
      fee += cfg[sub] * qty;
    } else {
      ordinaryWeight += (Number(it.weight) || 0) * qty;
      ordinaryVolume += ((Number(it.length) || 0) * (Number(it.width) || 0) * (Number(it.height) || 0) / 1e6) * qty;
    }
  }

  const hasOrdinary = items.some(it => !['phone', 'computer'].includes(it.subcategory || 'ordinary'));
  if (hasOrdinary) {
    if (cfg.perKg) {
      fee += cfg.perKg * ordinaryWeight;
    } else {
      fee += Math.max(cfg.min, cfg.perCbm(ordinaryVolume) * ordinaryVolume);
    }
  }

  return { fee: Math.round(fee), label: cfg.label };
}

function listModes() {
  return Object.entries(MODES).map(([id, m]) => ({ id, label: m.label, forbidsDevices: !!m.forbidsDevices }));
}

module.exports = { computeShipping, listModes, ShippingError, MODES };
