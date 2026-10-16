/**
 * ai/nlu/intents.js
 * ----------------------------------------------------------------------------
 * Moteur de comprehension a regles : detecte ce que l'utilisateur veut dire
 * (intention) a partir de son message, meme mal orthographie, et prepare une
 * reponse. C'est ce module que RuleBasedProvider utilise ; un futur
 * OllamaProvider n'en aura pas besoin (le modele de langage comprendra
 * nativement), ce qui montre bien la separation des responsabilites.
 *
 * ⚠️ Honnêteté : ceci reste un système à règles/motifs, pas un vrai modèle de
 * langage. Il comprend beaucoup plus de formulations, fautes et synonymes
 * qu'un simple mot-clé, mais il ne "réfléchit" pas comme un LLM.
 * ----------------------------------------------------------------------------
 */

const { normalize, levenshtein, findClosestWord, findClosestWordStrict } = require('./fuzzyMatch');
const { CONCEPTS, FULL_VOCABULARY, WORD_TO_CONCEPTS } = require('./synonyms');

const CATEGORY_LABELS = {
  'sneakers': 'Sneakers & Baskets',
  'montres-bijoux': 'Montres & Bijoux',
  'iphone-apple': 'iPhone & Apple',
  'samsung': 'Samsung'
};

const CONCEPT_TO_CATEGORY = {
  iphone: 'iphone-apple', macbook: 'iphone-apple', ipad: 'iphone-apple', airpods: 'iphone-apple',
  montre: 'montres-bijoux', bracelet: 'montres-bijoux',
  sneakers: 'sneakers',
  samsung: 'samsung'
};

const GENERAL_TECH_QA = [
  { keys: ['ios android', 'ios ou android', 'difference ios android'],
    a: "iOS (Apple) est plus fermé mais très fluide et bien intégré à l'écosystème Apple. Android (Samsung et autres) est plus ouvert et personnalisable, avec plus de choix de marques et de prix. Les deux sont d'excellents choix selon vos habitudes." },
  { keys: ['ram', 'memoire vive'],
    a: "La RAM (mémoire vive) permet de faire tourner plusieurs applications en même temps sans ralentir. Plus il y en a, plus l'appareil reste fluide au quotidien." },
  { keys: ['stockage', 'combien de go', 'memoire interne'],
    a: "Le stockage (Go/To) détermine combien de photos, vidéos et applications vous pouvez garder. 128-256 Go suffit pour un usage normal ; visez 512 Go ou plus si vous prenez beaucoup de photos/vidéos." },
  { keys: ['pro max', 'pro ou pro max', 'difference pro promax'],
    a: "La version 'Pro Max' a généralement un écran plus grand et une meilleure autonomie que la version 'Pro' simple, pour un prix plus élevé. Les autres fonctionnalités (caméra, puce) sont souvent identiques." },
  { keys: ['apple samsung', 'apple ou samsung', 'iphone ou samsung'],
    a: "Apple (iPhone) mise sur un écosystème fermé et cohérent (iOS, Mac, iPad ensemble). Samsung (Galaxy) mise sur Android avec plus de choix de modèles et de prix. Le meilleur choix dépend surtout de vos habitudes et de votre budget." }
];

/** Extrait les mots significatifs (>=2 lettres) d'un texte normalisé */
function tokenize(text) {
  return normalize(text).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Detecte les concepts presents dans un texte, avec tolerance aux fautes de frappe */
function detectConcepts(text) {
  const words = tokenize(text);
  const concepts = new Set();
  words.forEach(w => {
    const corrected = FULL_VOCABULARY.includes(w) ? w : findClosestWordStrict(w, FULL_VOCABULARY);
    if (corrected && WORD_TO_CONCEPTS[corrected]) {
      WORD_TO_CONCEPTS[corrected].forEach(c => concepts.add(c));
    }
  });
  return concepts;
}

// Mots trop génériques/partagés entre plusieurs produits pour, à eux seuls,
// identifier un produit précis (ex: "pro" est dans MacBook Pro, iPhone 16 Pro,
// iPhone 15 Pro, AirPods Pro...). Ils servent seulement à affiner ensuite.
const GENERIC_TITLE_WORDS = new Set(['pro', 'max', 'plus', 'mini', 'air', 'vendor']);

/** Cherche quels produits du catalogue sont mentionnes dans le texte.
 *  Corrige d'abord les fautes de frappe de la requête (via le vocabulaire des
 *  titres), puis exige que les mots DISTINCTIFS du titre (hors mots génériques
 *  comme "pro"/"max") soient tous retrouvés (exactement ou à une faute près).
 *  Affine ensuite avec les mots génériques si la requête les mentionne
 *  explicitement (ex: distinguer "iPhone 16 Pro" de "iPhone 16 Pro Max"). */
function extractProductMentions(text, products) {
  const queryWords = tokenize(text);

  const titleVocab = new Set();
  products.forEach(p => normalize(p.title).split(/[^a-z0-9]+/).forEach(w => { if (w.length >= 2) titleVocab.add(w); }));
  const vocabArr = Array.from(titleVocab);

  const correctedQueryWords = new Set(
    queryWords.map(w => (titleVocab.has(w) ? w : (findClosestWord(w, vocabArr) || w)))
  );

  function wordIsPresent(word) {
    if (correctedQueryWords.has(word)) return true;
    if (word.length < 3) return false; // trop court pour une comparaison floue fiable ("16", "m4"...)
    for (const qw of correctedQueryWords) {
      if (qw.length >= 3 && levenshtein(qw, word) <= 1) return true;
    }
    return false;
  }

  let mentioned = products.filter(p => {
    const titleWords = normalize(p.title).split(/[^a-z0-9]+/).filter(w => w.length >= 2 && w !== 'vendor');
    const distinctiveWords = titleWords.filter(w => !GENERIC_TITLE_WORDS.has(w));
    if (distinctiveWords.length === 0) return false;
    return distinctiveWords.every(wordIsPresent);
  });

  // Affinage : si la requête mentionne des mots génériques ("pro", "max"...),
  // on privilégie les produits dont l'ensemble EXACT de ces mots correspond,
  // pour distinguer par ex. "iPhone 16 Pro" de "iPhone 16 Pro Max".
  const GENERIC_TAGS = ['pro', 'max', 'plus', 'mini'];
  const presentGenericTags = GENERIC_TAGS.filter(t => correctedQueryWords.has(t));
  if (presentGenericTags.length && mentioned.length > 1) {
    const exact = mentioned.filter(p => {
      const titleGeneric = normalize(p.title).split(/[^a-z0-9]+/).filter(w => GENERIC_TAGS.includes(w));
      return titleGeneric.length === presentGenericTags.length && presentGenericTags.every(t => titleGeneric.includes(t));
    });
    if (exact.length) mentioned = exact;
  }

  return mentioned;
}

function formatPrice(n) {
  return Number(n).toLocaleString('fr-FR') + ' FCFA';
}

function describeProduct(p) {
  return `📦 ${p.title}\n💰 ${formatPrice(p.price)}\n\n${p.description || 'Produit premium, qualité garantie.'}`;
}

/**
 * Tente de reconnaitre une COMMANDE D'ACTION (parametres, recherche, navigation)
 * plutot qu'une simple question. Retourne { text, actions } ou null.
 */
function tryDetectCommand(text) {
  const norm = normalize(text);

  if (/(active|mets|passe|allume).*(mode )?sombre/.test(norm)) {
    return { text: "C'est fait, le mode sombre est activé 🌙", actions: [{ type: 'SET_THEME', value: 'dark' }] };
  }
  if (/(active|mets|passe|allume).*(mode )?clair/.test(norm)) {
    return { text: "C'est fait, le mode clair est activé ☀️", actions: [{ type: 'SET_THEME', value: 'light' }] };
  }
  if (/(vide|efface|supprime).*(historique)/.test(norm)) {
    return { text: "Votre historique de recherche a été vidé ✅", actions: [{ type: 'CLEAR_SEARCH_HISTORY' }] };
  }
  if (/(vide|efface|supprime).*(favoris)/.test(norm)) {
    return { text: "Tous vos favoris ont été retirés ✅", actions: [{ type: 'CLEAR_FAVORITES' }] };
  }
  if (/(ouvre|affiche|montre).*(commande)/.test(norm)) {
    return { text: "Voici vos commandes 📦", actions: [{ type: 'OPEN_ORDERS' }] };
  }
  if (/(ouvre|affiche|montre).*(favoris)/.test(norm)) {
    return { text: "Voici vos favoris ❤️", actions: [{ type: 'OPEN_FAVORITES' }] };
  }
  if (/(ouvre|affiche|montre).*(param)/.test(norm)) {
    return { text: "Voici vos paramètres ⚙️", actions: [{ type: 'OPEN_SETTINGS' }] };
  }
  const searchMatch = norm.match(/(?:cherche|recherche|trouve[\s-]?moi|je veux(?! vendre)|je cherche)\s+(?:un |une |des |le |la |les )?(.+)/);
  if (searchMatch && searchMatch[1] && searchMatch[1].length > 1) {
    const term = searchMatch[1].trim();
    return { text: `Je lance la recherche pour "${term}" 🔍`, actions: [{ type: 'RUN_SEARCH', query: term }] };
  }
  return null;
}

function tryCompareProducts(text, products) {
  const norm = normalize(text);
  if (!/(compare|difference|vs|versus|lequel|meilleur)/.test(norm)) return null;
  const mentioned = extractProductMentions(text, products);
  if (mentioned.length < 2) return null;
  const [a, b] = mentioned;
  const priceDiff = Math.abs(a.price - b.price);
  const cheaper = a.price <= b.price ? a : b;
  return `Comparaison rapide :\n\n📱 ${a.title} — ${formatPrice(a.price)}\n${(a.description || '').slice(0, 130)}...\n\n📱 ${b.title} — ${formatPrice(b.price)}\n${(b.description || '').slice(0, 130)}...\n\n💡 ${cheaper.title} est moins cher de ${formatPrice(priceDiff)}. Voulez-vous plus de détails sur l'un des deux ?`;
}

function tryBudgetAdvice(text, products) {
  const norm = normalize(text);
  const hasBudgetWord = /(budget|combien|moins de|max|maximum|autour de|jai|j ai)/.test(norm);
  const numberMatch = text.match(/(\d[\d\s.,]{2,})\s*(fcfa|f\b|xof)?/i);
  if (!hasBudgetWord || !numberMatch) return null;
  const budget = parseInt(numberMatch[1].replace(/[^\d]/g, ''), 10);
  if (!budget || budget < 500) return null;
  const affordable = products.filter(p => p.price <= budget).sort((a, b) => b.price - a.price).slice(0, 3);
  if (!affordable.length) {
    const cheapest = products.slice().sort((a, b) => a.price - b.price)[0];
    return `Avec ${formatPrice(budget)}, aucun produit ne rentre exactement dans ce budget. Le moins cher de notre catalogue est ${cheapest.title} à ${formatPrice(cheapest.price)}.`;
  }
  const list = affordable.map(p => `• ${p.title} — ${formatPrice(p.price)}`).join('\n');
  return `Avec un budget d'environ ${formatPrice(budget)}, voici ce que je recommande :\n${list}\n\nVoulez-vous plus de détails sur l'un de ces produits ?`;
}

function tryProductInfo(text, products, lastProductTitle) {
  const mentioned = extractProductMentions(text, products);
  if (mentioned.length === 0) {
    const norm = normalize(text);
    const isFollowUp = /(prix|cout|caracteristique|specs|detail|description|fiche technique|en dire plus|plus d.info|dis.m.en plus|combien)/.test(norm);
    if (lastProductTitle && isFollowUp) {
      const p = products.find(x => x.title === lastProductTitle);
      if (p) return { text: describeProduct(p), productTitle: p.title };
    }
    return null;
  }
  const p = mentioned[0];
  return { text: describeProduct(p), productTitle: p.title };
}

const FAQ_BY_CONCEPT = {
  livraison: "Nous proposons 4 modes de livraison : Avion Premium (3-7j), Avion Économique (10-30j), Bateau Économique (45-60j) et Bateau Premium (30-45j). Le prix dépend du poids/volume et du type de produit.",
  paiement: "Le paiement se fait via Wave (Orange Money et MTN Mobile Money sont aussi prévus). Après votre commande, vous recevez un reçu avec un lien de paiement, puis vous envoyez la preuve sur WhatsApp pour validation.",
  commande: "Vous pouvez suivre votre commande dans 'Mes commandes'. Les statuts sont : En attente de paiement, Paiement confirmé, Préparation, Expédition, Livraison terminée.",
  compte: "Créez un compte via l'icône 👤 en haut à droite pour retrouver votre historique de commandes et vos favoris à tout moment.",
  favoris: "Cliquez sur le cœur affiché sur une fiche produit pour l'ajouter à vos favoris. Retrouvez-les ensuite dans 'Mes favoris'."
};

function tryFAQ(text, products) {
  const concepts = detectConcepts(text);
  for (const c of ['livraison', 'paiement', 'commande', 'compte', 'favoris']) {
    if (concepts.has(c)) return FAQ_BY_CONCEPT[c];
  }
  for (const [concept, category] of Object.entries(CONCEPT_TO_CATEGORY)) {
    if (concepts.has(concept)) {
      const list = products.filter(p => p.category === category);
      if (!list.length) continue;
      const names = list.map(p => p.title).join(', ');
      return `Dans cette catégorie (${CATEGORY_LABELS[category] || category}), nous avons : ${names}. Voulez-vous que je vous en présente un en particulier ?`;
    }
  }
  return null;
}

function tryGeneralTech(text) {
  const norm = normalize(text);
  const match = GENERAL_TECH_QA.find(qa => qa.keys.some(k => norm.includes(normalize(k))));
  return match ? match.a : null;
}

function isGreeting(text) {
  return /^(bonjour|salut|hello|coucou|slt|bjr|bsr|cc)\b/.test(normalize(text));
}
function isThanks(text) {
  return /merci/.test(normalize(text));
}

/** Detecte si le message indique que l'utilisateur parle en tant que VENDEUR
 *  (veut vendre/publier une annonce) plutot qu'acheteur. Sert a adapter le
 *  ton de l'assistant et, plus tard, a orienter vers l'assistant vendeur. */
function isSellerIntent(text) {
  const norm = normalize(text);
  return /(je veux vendre|j.ai un produit a vendre|vendre mon|publier une annonce|creer une annonce|devenir vendeur|je suis vendeur|mettre en vente)/.test(norm);
}

/** Dernier recours avant le repli honnete "je ne sais pas" : tente de
 *  reformuler la phrase en corrigeant chaque mot via le vocabulaire connu
 *  (produits + concepts FAQ), puis relance une detection FAQ/produit sur la
 *  version corrigee. Permet de comprendre des formulations tres imprecises
 *  ou mal orthographiees qui n'auraient matche aucune regle telle quelle. */
function tryReformulation(text, products) {
  const words = tokenize(text);
  if (words.length === 0) return null;

  const vocabulary = Array.from(new Set([
    ...FULL_VOCABULARY,
    ...products.flatMap(p => normalize(p.title).split(/[^a-z0-9]+/).filter(w => w.length >= 3))
  ]));

  let changed = false;
  const reformulated = words.map(w => {
    if (vocabulary.includes(w) || w.length < 4) return w;
    const corrected = findClosestWord(w, vocabulary);
    if (corrected && corrected !== w) { changed = true; return corrected; }
    return w;
  }).join(' ');

  if (!changed) return null;

  // Relance une detection FAQ sur la phrase reformulee (on ne relance pas la
  // detection produit ici : extractProductMentions fait deja sa propre
  // tolerance aux fautes en interne, pas besoin de la doubler).
  const faq = tryFAQ(reformulated, products);
  if (faq) {
    return `Je comprends votre question comme : "${reformulated}" — ${faq}`;
  }
  return null;
}

module.exports = {
  detectConcepts, extractProductMentions, describeProduct, formatPrice,
  tryDetectCommand, tryCompareProducts, tryBudgetAdvice, tryProductInfo,
  tryFAQ, tryGeneralTech, tryReformulation, isGreeting, isThanks, isSellerIntent
};
