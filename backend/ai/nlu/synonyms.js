/**
 * ai/nlu/synonyms.js
 * ----------------------------------------------------------------------------
 * Regroupe des mots differents sous un meme "concept". Permet de comprendre
 * "telephone", "smartphone", "tel", "portable" comme designant la meme chose
 * qu' "iPhone", sans avoir a lister chaque formulation dans chaque regle.
 * ----------------------------------------------------------------------------
 */

const CONCEPTS = {
  iphone: ['iphone', 'telephone', 'tel', 'smartphone', 'portable', 'phone'],
  macbook: ['macbook', 'ordinateur', 'ordi', 'pc', 'laptop'],
  ipad: ['ipad', 'tablette', 'tablet'],
  airpods: ['airpods', 'ecouteurs', 'casque', 'earphones', 'oreillette'],
  montre: ['montre', 'watch', 'rolex'],
  bracelet: ['bracelet', 'bijou', 'bijoux'],
  sneakers: ['sneakers', 'basket', 'baskets', 'chaussure', 'chaussures'],
  samsung: ['samsung', 'galaxy'],
  apple: ['apple', 'iphone', 'macbook', 'ipad', 'airpods'],
  livraison: ['livraison', 'delai', 'expedition', 'shipping', 'transport'],
  paiement: ['paiement', 'payer', 'wave', 'money', 'argent', 'orange money', 'mtn'],
  prix: ['prix', 'cout', 'tarif', 'budget', 'cher', 'combien'],
  commande: ['commande', 'suivi', 'statut', 'tracking', 'colis'],
  compte: ['compte', 'inscription', 'connexion', 'login', 'inscrire'],
  favoris: ['favori', 'favoris', 'coeur', 'wishlist'],
  bonjour: ['bonjour', 'salut', 'hello', 'coucou', 'slt', 'bjr', 'bsr'],
  merci: ['merci', 'thanks', 'remerciement'],
  parametres: ['parametre', 'parametres', 'reglage', 'reglages', 'settings'],
  theme_sombre: ['sombre', 'dark', 'noir'],
  theme_clair: ['clair', 'light', 'blanc']
};

/** Liste a plat de tout le vocabulaire connu (utilise pour la correction de fautes) */
const FULL_VOCABULARY = Array.from(
  new Set(Object.values(CONCEPTS).flat())
);

/** Table inverse : mot -> liste des concepts auxquels il appartient */
const WORD_TO_CONCEPTS = {};
Object.entries(CONCEPTS).forEach(([concept, words]) => {
  words.forEach(w => {
    if (!WORD_TO_CONCEPTS[w]) WORD_TO_CONCEPTS[w] = [];
    WORD_TO_CONCEPTS[w].push(concept);
  });
});

module.exports = { CONCEPTS, FULL_VOCABULARY, WORD_TO_CONCEPTS };
