/**
 * ai/nlu/fuzzyMatch.js
 * ----------------------------------------------------------------------------
 * Outils de tolerance aux fautes de frappe, partages par la recherche
 * intelligente et le moteur de comprehension de l'assistant.
 * ----------------------------------------------------------------------------
 */

function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // retire les accents
    .trim();
}

/** Distance de Levenshtein classique (nombre minimal d'editions pour passer de a a b) */
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/** Trouve, dans une liste de mots connus, le plus proche d'un mot saisi (tolerance aux fautes) */
function findClosestWord(word, vocabulary) {
  const norm = normalize(word);
  if (vocabulary.includes(norm)) return norm;
  let best = null, bestDist = Infinity;
  for (const candidate of vocabulary) {
    if (Math.abs(candidate.length - norm.length) > 3) continue;
    const d = levenshtein(norm, candidate);
    const threshold = norm.length <= 4 ? 1 : 2;
    if (d <= threshold && d < bestDist) { bestDist = d; best = candidate; }
  }
  return best;
}

/** Variante STRICTE (distance <= 1 seulement), pour les cas ou un faux positif
 *  est couteux : ex. detecter le concept "compte" a partir du mot "complete"
 *  (distance 2) enverrait une reponse totalement hors-sujet. Utilisee pour la
 *  detection de concepts FAQ, moins permissive que la recherche produit. */
function findClosestWordStrict(word, vocabulary) {
  const norm = normalize(word);
  if (vocabulary.includes(norm)) return norm;
  if (norm.length < 4) return null; // trop court pour une comparaison floue fiable
  let best = null, bestDist = Infinity;
  for (const candidate of vocabulary) {
    if (Math.abs(candidate.length - norm.length) > 2) continue;
    const d = levenshtein(norm, candidate);
    if (d <= 1 && d < bestDist) { bestDist = d; best = candidate; }
  }
  return best;
}

module.exports = { normalize, levenshtein, findClosestWord, findClosestWordStrict };
