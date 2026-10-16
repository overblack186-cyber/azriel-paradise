/**
 * ai/nlu/searchEngine.js
 * ----------------------------------------------------------------------------
 * Recherche intelligente cote backend : nom, categorie, marque, vendeur, prix,
 * avec tolerance aux fautes de frappe ET comprehension des synonymes (ex:
 * "telephone" trouve les iPhone). Les resultats sont classes par pertinence,
 * pas juste renvoyes dans l'ordre du catalogue. Utilise par routes/search.js
 * et par l'action RUN_SEARCH declenchee par l'assistant IA.
 *
 * Rapidite : le catalogue est petit (quelques dizaines de produits), donc
 * tout ceci reste un simple parcours en memoire (aucune requete SQL couteuse,
 * aucune boucle imbriquee sur de gros volumes) - la recherche repond en
 * largement moins d'une milliseconde.
 * ----------------------------------------------------------------------------
 */

const { normalize, findClosestWord } = require('./fuzzyMatch');
const { CONCEPTS, WORD_TO_CONCEPTS } = require('./synonyms');

function buildVocabulary(products) {
  const words = new Set();
  products.forEach(p => {
    normalize(p.title).split(/[^a-z0-9]+/).filter(Boolean).forEach(w => words.add(w));
    normalize(p.category).split(/[^a-z0-9]+/).filter(Boolean).forEach(w => words.add(w));
    if (p.brand) normalize(p.brand).split(/[^a-z0-9]+/).filter(Boolean).forEach(w => words.add(w));
  });
  return Array.from(words);
}

// Concepts "parapluie" (regroupent plusieurs types de produits differents,
// ex: 'apple' contient iphone/macbook/ipad/airpods) : a exclure de
// l'expansion par synonymes pour la RECHERCHE, sous peine de faire remonter
// un MacBook quand on cherche "iPhone" simplement parce que les deux sont
// Apple. Reste utile ailleurs (FAQ par categorie) mais pas ici.
const UMBRELLA_CONCEPTS = new Set(['apple']);

/** Etend un mot de recherche a tous les mots synonymes de son "concept"
 *  (ex: "telephone" -> aussi chercher "iphone", "smartphone", "portable"...).
 *  Retourne toujours au moins le mot d'origine. */
function expandWithSynonyms(word) {
  const results = new Set([word]);
  const concepts = WORD_TO_CONCEPTS[word];
  if (concepts) {
    concepts.forEach(concept => {
      if (UMBRELLA_CONCEPTS.has(concept)) return;
      (CONCEPTS[concept] || []).forEach(syn => results.add(syn));
    });
  }
  return Array.from(results);
}

/**
 * @param {Array<object>} products - catalogue (depuis productRepository.getAll())
 * @param {object} filters - { query, category, minPrice, maxPrice, inStockOnly, brand, vendor }
 * @returns {{ results: Array<object>, correctedFrom: string|null, effectiveQuery: string }}
 */
function search(products, filters = {}) {
  const { query = '', category = 'all', minPrice, maxPrice, inStockOnly = false, brand, vendor } = filters;
  const vocabulary = buildVocabulary(products);
  const normQuery = normalize(query);

  let effectiveQuery = query;
  let correctedFrom = null;

  // Termes de recherche, etendus avec leurs synonymes (ex: "telephone" -> ["telephone","iphone","smartphone",...])
  const queryTerms = normQuery ? normQuery.split(/[^a-z0-9]+/).filter(Boolean) : [];
  const expandedTerms = queryTerms.length
    ? Array.from(new Set(queryTerms.flatMap(expandWithSynonyms)))
    : [];

  /** Score de pertinence d'un produit pour la requete (0 = pas de match).
   *  Plus le score est eleve, plus le resultat est pertinent :
   *    100 = titre strictement identique a la requete
   *     60 = titre commence par la requete
   *     40 = requete (ou un synonyme) trouve dans le titre
   *     20 = requete (ou un synonyme) trouve dans la categorie ou la marque */
  function scoreProduct(p) {
    if (!normQuery) return 1; // pas de recherche texte -> tous egaux, tries par defaut ensuite
    const title = normalize(p.title);
    const cat = normalize(p.category);
    const brandNorm = normalize(p.brand || '');

    if (title === normQuery) return 100;
    if (title.startsWith(normQuery)) return 60;

    let score = 0;
    for (const term of expandedTerms) {
      if (title.includes(term)) score = Math.max(score, 40);
      else if (cat.includes(term) || brandNorm.includes(term)) score = Math.max(score, 20);
    }
    return score;
  }

  let scored = products.map(p => ({ product: p, score: scoreProduct(p) }));
  let matched = scored.filter(s => s.score > 0);

  if (normQuery && matched.length === 0) {
    // Tolerance aux fautes : on cherche le mot du vocabulaire le plus proche pour chaque terme
    for (const term of queryTerms) {
      const corrected = findClosestWord(term, vocabulary);
      if (corrected) {
        correctedFrom = query;
        effectiveQuery = corrected;
        const correctedExpanded = expandWithSynonyms(corrected);
        scored = products.map(p => {
          const title = normalize(p.title);
          const hit = correctedExpanded.some(t => title.includes(t));
          return { product: p, score: hit ? 40 : 0 };
        });
        matched = scored.filter(s => s.score > 0);
        if (matched.length) break;
      }
    }
  }

  const filtered = matched.filter(({ product: p }) => {
    if (category !== 'all' && p.category !== category) return false;
    if (brand && normalize(p.brand || '') !== normalize(brand)) return false;
    if (vendor && normalize(p.vendor || '') !== normalize(vendor)) return false;
    if (typeof minPrice === 'number' && p.price < minPrice) return false;
    if (typeof maxPrice === 'number' && p.price > maxPrice) return false;
    if (inStockOnly && !p.in_stock) return false;
    return true;
  });

  // Classement intelligent : score de pertinence decroissant, puis prix croissant
  // (a pertinence egale, montrer d'abord les options les plus abordables)
  filtered.sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  return {
    results: filtered.map(f => f.product),
    correctedFrom,
    effectiveQuery
  };
}

/** Suggestions courtes pendant la saisie (5 max), deja classees par pertinence */
function suggest(products, query, limit = 5) {
  if (!query || query.trim().length < 2) return [];
  const { results } = search(products, { query });
  return results.slice(0, limit).map(p => ({ title: p.title, category: p.category, price: p.price }));
}

module.exports = { search, suggest, buildVocabulary, expandWithSynonyms };
