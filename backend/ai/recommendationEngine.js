/**
 * ai/recommendationEngine.js
 * ----------------------------------------------------------------------------
 * Suggestions de produits. Comme le reste du module ai/, ceci reste des
 * regles simples et explicables (pas un modele de recommandation entraine) :
 *   - similar        -> meme categorie, prix proche
 *   - popular        -> les plus consultes (vraies donnees, pas une estimation)
 *   - newArrivals    -> les derniers produits ajoutes au catalogue (id le plus haut)
 *   - recentlyViewed -> delegue a memoryRepository (deja par utilisateur/session)
 *   - personalized   -> combine favoris + recherches + produits vus
 *   - fromFavorites  -> autres produits des memes categories/marques que les favoris
 *   - fromSearches   -> re-execute les dernieres recherches de l'utilisateur
 * ----------------------------------------------------------------------------
 */

const productRepo = require('../db/repositories/productRepository');
const memoryRepo = require('../db/repositories/memoryRepository');
const favoriteRepo = require('../db/repositories/favoriteRepository');
const { search } = require('./nlu/searchEngine');

/** Produits similaires a un produit donne : meme categorie, tries par
 *  proximite de prix (plus le prix est proche, plus c'est pertinent). */
function getSimilarProducts(productTitle, limit = 4) {
  const target = productRepo.getByTitle(productTitle);
  if (!target) return [];
  const sameCategory = productRepo.getByCategory(target.category).filter(p => p.title !== target.title);
  return sameCategory
    .sort((a, b) => Math.abs(a.price - target.price) - Math.abs(b.price - target.price))
    .slice(0, limit);
}

/** Produits les plus consultes (donnees reelles issues de viewed_products). */
function getPopularProducts(limit = 6) {
  const rows = memoryRepo.getMostViewedProducts(limit);
  const all = productRepo.getAll();
  const byTitle = new Map(all.map(p => [p.title, p]));
  const popular = rows.map(r => byTitle.get(r.product_title)).filter(Boolean);
  // Complete avec les produits les plus chers si pas assez de donnees de
  // consultation (site neuf sans historique) plutot que de renvoyer une liste vide
  if (popular.length < limit) {
    const already = new Set(popular.map(p => p.title));
    const filler = all.filter(p => !already.has(p.title)).slice(0, limit - popular.length);
    return [...popular, ...filler];
  }
  return popular;
}

/** Derniers produits ajoutes au catalogue (id croissant = ordre d'insertion). */
function getNewArrivals(limit = 6) {
  return productRepo.getAll().sort((a, b) => b.id - a.id).slice(0, limit);
}

/** Produits recemment consultes par l'utilisateur/la session (memoire persistee en base). */
function getRecentlyViewed({ userId = null, sessionId = null }, limit = 6) {
  const rows = memoryRepo.getRecentlyViewed({ userId, sessionId }, limit);
  const all = productRepo.getAll();
  const byTitle = new Map(all.map(p => [p.title, p]));
  return rows.map(r => byTitle.get(r.product_title)).filter(Boolean);
}

/** Recommandations basees sur les favoris : produits des memes categories/
 *  marques que ceux mis en favoris, en excluant les favoris eux-memes. */
function getRecommendationsFromFavorites(userId, limit = 6) {
  if (!userId) return [];
  const favs = favoriteRepo.list(userId).map(f => f.product_title);
  if (!favs.length) return [];
  const all = productRepo.getAll();
  const favProducts = all.filter(p => favs.includes(p.title));
  const favCategories = new Set(favProducts.map(p => p.category));
  const favBrands = new Set(favProducts.map(p => p.brand).filter(Boolean));

  const scored = all
    .filter(p => !favs.includes(p.title))
    .map(p => {
      let score = 0;
      if (favCategories.has(p.category)) score += 2;
      if (p.brand && favBrands.has(p.brand)) score += 1;
      return { product: p, score };
    })
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(s => s.product);
}

/** Recommandations basees sur les dernieres recherches : re-execute chaque
 *  recherche recente et agrege les meilleurs resultats (sans doublons). */
function getRecommendationsFromSearches({ userId = null, sessionId = null }, limit = 6) {
  const recent = memoryRepo.getRecentSearches({ userId, sessionId }, 5);
  if (!recent.length) return [];
  const all = productRepo.getAll();
  const seen = new Set();
  const results = [];
  for (const { query } of recent) {
    const { results: found } = search(all, { query });
    for (const p of found) {
      if (!seen.has(p.title)) {
        seen.add(p.title);
        results.push(p);
        if (results.length >= limit) return results;
      }
    }
  }
  return results;
}

/** Recommandations "personnalisees" : combine favoris + recherches + produits
 *  vus recemment, dedupliquees, pour un utilisateur ou une session donnee. */
function getPersonalizedRecommendations({ userId = null, sessionId = null }, limit = 8) {
  const fromFavorites = userId ? getRecommendationsFromFavorites(userId, limit) : [];
  const fromSearches = getRecommendationsFromSearches({ userId, sessionId }, limit);
  const viewed = getRecentlyViewed({ userId, sessionId }, limit);

  const seen = new Set();
  const combined = [];
  // Priorite : favoris (signal le plus fort) > recherches > vus recemment
  for (const list of [fromFavorites, fromSearches, viewed]) {
    for (const p of list) {
      if (!seen.has(p.title)) {
        seen.add(p.title);
        combined.push(p);
        if (combined.length >= limit) return combined;
      }
    }
  }

  // Si aucun signal disponible (nouvel utilisateur), on complete avec les
  // produits populaires plutot que de renvoyer une liste vide.
  if (combined.length < limit) {
    const popular = getPopularProducts(limit);
    for (const p of popular) {
      if (!seen.has(p.title)) {
        seen.add(p.title);
        combined.push(p);
        if (combined.length >= limit) break;
      }
    }
  }
  return combined;
}

module.exports = {
  getSimilarProducts,
  getPopularProducts,
  getNewArrivals,
  getRecentlyViewed,
  getRecommendationsFromFavorites,
  getRecommendationsFromSearches,
  getPersonalizedRecommendations
};
