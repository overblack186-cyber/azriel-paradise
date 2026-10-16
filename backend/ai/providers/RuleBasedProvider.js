/**
 * ai/providers/RuleBasedProvider.js
 * ----------------------------------------------------------------------------
 * Implementation ACTUELLE du contrat AIProvider : un moteur a regles/motifs
 * (pas de reseau de neurones). C'est le provider utilise par defaut tant
 * qu'aucun modele local (Ollama) n'est connecte.
 *
 * ⚠️ Honnêteté : ce provider "comprend" via des expressions regulieres, des
 * synonymes et de la tolerance aux fautes de frappe (Levenshtein) - pas via
 * un vrai apprentissage du langage. Il donne une impression de conversation
 * naturelle sur un perimetre precis (produits, livraison, paiement, conseils),
 * mais sort rapidement de ses limites sur des questions totalement inedites.
 * ----------------------------------------------------------------------------
 */

const AIProvider = require('./AIProvider');
const intents = require('../nlu/intents');

class RuleBasedProvider extends AIProvider {
  async reply({ userMessage, history = [], user = null, products = [] }) {
    // 1. Contexte : dernier produit dont on a parle (pour les questions de suivi
    //    du type "et son prix ?")
    const lastProductMsg = [...history].reverse().find(m => m.intent === 'product_info');
    const lastProductTitle = lastProductMsg ? lastProductMsg.productTitle : null;

    // 2. Commandes d'action (parametres, recherche, navigation)
    const command = intents.tryDetectCommand(userMessage);
    if (command) return { text: command.text, intent: 'command', actions: command.actions };

    // 3. Intention "je veux vendre" -> bascule de ton + action pour memoriser
    //    le role cote compte (persistee par AIService/route si utilisateur connecte)
    if (intents.isSellerIntent(userMessage)) {
      const actions = user ? [{ type: 'SET_ROLE', value: 'seller' }] : [];
      return {
        text: "Parfait, je passe en mode assistant vendeur 🛍️. Donnez-moi le nom du produit, sa catégorie, son état et (si vous le savez) son prix : je peux générer un titre, une description, des mots-clés, des hashtags et vous conseiller un prix basé sur des articles similaires déjà en ligne.",
        intent: 'seller_mode',
        actions
      };
    }

    // 4. Politesse (ton adapte selon acheteur/vendeur si connu)
    if (intents.isGreeting(userMessage)) {
      const firstName = user && user.name ? `, ${user.name.split(' ')[0]}` : '';
      const sellerHint = user && (user.role === 'seller' || user.role === 'both')
        ? " Je peux aussi vous aider à rédiger vos annonces (titre, description, prix conseillé) si vous vendez un produit."
        : '';
      return {
        text: `Bonjour${firstName} ! 😊 Je peux vous aider à choisir un produit, comparer deux articles, ou répondre à vos questions sur la livraison, le paiement, ou la technologie en général.${sellerHint} Que puis-je faire pour vous ?`,
        intent: 'greeting'
      };
    }
    if (intents.isThanks(userMessage)) {
      return { text: "Avec plaisir ! N'hésitez pas si vous avez d'autres questions 🙌", intent: 'thanks' };
    }

    // 5. Comparaison de produits
    const compare = intents.tryCompareProducts(userMessage, products);
    if (compare) return { text: compare, intent: 'compare' };

    // 6. Conseil budget
    const budget = intents.tryBudgetAdvice(userMessage, products);
    if (budget) return { text: budget, intent: 'budget_advice' };

    // 7. Info sur un produit precis (avec memoire de contexte)
    const productInfo = intents.tryProductInfo(userMessage, products, lastProductTitle);
    if (productInfo) return { text: productInfo.text, intent: 'product_info', productTitle: productInfo.productTitle };

    // 8. FAQ (livraison, paiement, commande, compte, favoris, categories)
    const faq = intents.tryFAQ(userMessage, products);
    if (faq) return { text: faq, intent: 'faq' };

    // 9. Culture technologique generale
    const tech = intents.tryGeneralTech(userMessage);
    if (tech) return { text: tech, intent: 'general_tech' };

    // 10. Reformulation de dernier recours : corrige les mots inconnus et
    //     retente une detection FAQ avant d'abandonner completement.
    const reformulated = intents.tryReformulation(userMessage, products);
    if (reformulated) return { text: reformulated, intent: 'reformulated_faq' };

    // 11. Repli honnete
    return {
      text: "Je n'ai pas toute l'information pour répondre précisément à cette question 🤔. Je peux vous aider sur nos produits, la livraison, le paiement, ou vous mettre en contact avec un humain sur WhatsApp.",
      intent: 'fallback'
    };
  }
}

module.exports = RuleBasedProvider;
