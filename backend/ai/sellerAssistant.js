/**
 * ai/sellerAssistant.js
 * ----------------------------------------------------------------------------
 * Aide les vendeurs a rediger une annonce, a partir d'informations
 * STRUCTUREES qu'ils saisissent (nom du produit, categorie, marque, prix,
 * etat). Ceci est de la generation par gabarits (templates), pas une vraie
 * IA redactionnelle - c'est explique clairement au vendeur dans l'UI.
 *
 * Le conseil de prix se base UNIQUEMENT sur les prix deja presents dans la
 * base de donnees pour des produits de categorie/marque similaires (aucune
 * estimation par analyse d'image).
 * ----------------------------------------------------------------------------
 */

const productRepo = require('../db/repositories/productRepository');

const CATEGORY_LABELS = {
  'sneakers': 'Sneakers & Baskets',
  'montres-bijoux': 'Montres & Bijoux',
  'iphone-apple': 'iPhone & Apple',
  'samsung': 'Samsung'
};

const CONDITION_LABELS = {
  neuf: 'neuf, jamais utilisé',
  tres_bon: 'très bon état, quasiment neuf',
  bon: 'bon état, légers signes d\'usage',
  correct: 'état correct, fonctionnel'
};

function generateTitle({ name, brand, condition }) {
  const conditionTag = condition === 'neuf' ? 'NEUF' : (CONDITION_LABELS[condition] ? condition.replace('_', ' ').toUpperCase() : '');
  const parts = [name];
  if (brand && !name.toLowerCase().includes(brand.toLowerCase())) parts.push(`(${brand})`);
  if (conditionTag) parts.push(`– ${conditionTag}`);
  return parts.join(' ');
}

function generateDescription({ name, brand, category, condition, price }) {
  const condLabel = CONDITION_LABELS[condition] || 'en bon état';
  const catLabel = CATEGORY_LABELS[category] || category || '';
  return `${name}${brand ? ` (${brand})` : ''} — ${condLabel}. ` +
    `Disponible dès maintenant sur Asriel Paradise${catLabel ? ` dans la catégorie ${catLabel}` : ''}, ` +
    `au prix de ${Number(price).toLocaleString('fr-FR')} FCFA. Livraison rapide ou économique selon votre besoin, ` +
    `paiement sécurisé via Wave. Contactez-nous pour toute question sur ce produit.`;
}

function generateKeywords({ name, brand, category }) {
  const words = new Set();
  name.split(/\s+/).forEach(w => w.length > 2 && words.add(w.toLowerCase()));
  if (brand) words.add(brand.toLowerCase());
  if (category && CATEGORY_LABELS[category]) {
    CATEGORY_LABELS[category].split(/[\s&]+/).forEach(w => w.length > 2 && words.add(w.toLowerCase()));
  }
  words.add('asriel paradise');
  words.add('côte d\'ivoire');
  return Array.from(words);
}

function generateHashtags({ name, brand, category }) {
  const base = new Set();
  name.replace(/[^a-zA-Z0-9\s]/g, '').split(/\s+/).forEach(w => w.length > 2 && base.add('#' + w));
  if (brand) base.add('#' + brand.replace(/\s+/g, ''));
  if (category) base.add('#' + category.replace(/-/g, ''));
  base.add('#AsrielParadise');
  base.add('#CoteDivoire');
  base.add('#Abidjan');
  return Array.from(base).slice(0, 12);
}

/** Conseil de prix base sur les produits DEJA en base (meme categorie et/ou marque) */
function suggestPrice({ category, brand }) {
  const all = productRepo.getAll();
  let comparable = all.filter(p => p.category === category);
  if (brand) {
    const sameBrand = comparable.filter(p => (p.brand || '').toLowerCase() === brand.toLowerCase());
    if (sameBrand.length) comparable = sameBrand;
  }
  if (!comparable.length) {
    return { suggested: null, reason: "Pas assez de produits comparables dans le catalogue pour suggérer un prix.", sample: [] };
  }
  const prices = comparable.map(p => p.price).sort((a, b) => a - b);
  const min = prices[0];
  const max = prices[prices.length - 1];
  const median = prices[Math.floor(prices.length / 2)];
  return {
    suggested: median,
    range: { min, max },
    reason: `Basé sur ${comparable.length} produit(s) similaire(s) déjà au catalogue (prix entre ${min.toLocaleString('fr-FR')} et ${max.toLocaleString('fr-FR')} FCFA).`,
    sample: comparable.slice(0, 5).map(p => ({ title: p.title, price: p.price }))
  };
}

function suggestCategory(name) {
  const norm = name.toLowerCase();
  if (/(iphone|macbook|ipad|airpods|apple)/.test(norm)) return 'iphone-apple';
  if (/(samsung|galaxy)/.test(norm)) return 'samsung';
  if (/(montre|watch|rolex|bracelet|bijou)/.test(norm)) return 'montres-bijoux';
  if (/(basket|sneaker|chaussure)/.test(norm)) return 'sneakers';
  return null;
}

function generateFullListing(input) {
  const { name, brand = '', category, condition = 'bon', price } = input;
  const resolvedCategory = category || suggestCategory(name);
  return {
    title: generateTitle({ name, brand, condition }),
    description: generateDescription({ name, brand, category: resolvedCategory, condition, price }),
    keywords: generateKeywords({ name, brand, category: resolvedCategory }),
    hashtags: generateHashtags({ name, brand, category: resolvedCategory }),
    suggestedCategory: resolvedCategory,
    priceAdvice: price ? null : suggestPrice({ category: resolvedCategory, brand }),
    tips: generateListingTips(input)
  };
}

/** Conseils concrets pour ameliorer une annonce, bases sur des regles simples
 *  (longueur de description, presence de marque/etat/prix, coherence du prix
 *  par rapport au marche existant). Aucune IA ici, juste des heuristiques
 *  utiles - annoncees comme telles. */
function generateListingTips(input) {
  const { name = '', brand = '', category, condition, price, description = '' } = input;
  const tips = [];

  if (!brand) {
    tips.push("Ajoutez la marque du produit : les acheteurs filtrent souvent par marque, une annonce sans marque est moins visible.");
  }
  if (!condition) {
    tips.push("Précisez l'état du produit (neuf, très bon état, bon état...) : c'est l'une des premières informations que regardent les acheteurs.");
  }
  if (description && description.length < 40) {
    tips.push("Votre description est courte. Ajoutez quelques détails (état, accessoires inclus, raison de la vente) pour rassurer l'acheteur.");
  }
  if (name && name.length < 8) {
    tips.push("Le nom du produit est très court. Un titre plus précis (modèle, capacité de stockage, couleur...) attire davantage l'attention.");
  }
  if (typeof price === 'number') {
    const resolvedCategory = category || suggestCategory(name);
    const advice = suggestPrice({ category: resolvedCategory, brand });
    if (advice.suggested) {
      if (price > advice.range.max * 1.15) {
        tips.push(`Votre prix (${price.toLocaleString('fr-FR')} FCFA) est nettement plus élevé que les produits similaires du catalogue (jusqu'à ${advice.range.max.toLocaleString('fr-FR')} FCFA). Vérifiez qu'il se justifie (état, accessoires...), sinon l'annonce risque de moins convertir.`);
      } else if (price < advice.range.min * 0.7) {
        tips.push(`Votre prix (${price.toLocaleString('fr-FR')} FCFA) est nettement plus bas que les produits similaires (à partir de ${advice.range.min.toLocaleString('fr-FR')} FCFA). Assurez-vous que ce n'est pas une erreur de saisie.`);
      }
    }
  } else {
    tips.push("Aucun prix renseigné : utilisez le conseil de prix automatique pour partir d'une base cohérente avec le marché.");
  }
  if (!tips.length) {
    tips.push("Votre annonce contient les informations essentielles (marque, état, prix cohérent). Vous pouvez encore ajouter des photos nettes sous plusieurs angles pour rassurer davantage les acheteurs.");
  }
  return tips;
}

module.exports = { generateFullListing, suggestPrice, suggestCategory, generateTitle, generateDescription, generateKeywords, generateHashtags, generateListingTips };
