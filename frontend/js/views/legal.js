// Conditions generales et politique de confidentialite.
// Textes de base decrivant le fonctionnement REEL du site. A faire relire et
// completer par un professionnel du droit avant mise en production.
import { html, pageHead, setTitle } from '../ui.js';
import { footer } from './shop.js';

const DRAFT = html`<p class="small muted">Document de base à faire valider par un professionnel du droit (mentions légales, identité de l’éditeur, droit applicable).</p>`;

const CREDITS = [["MacBook Pro M4","MacBook Pro (16-inch, M4 Pro, Silver).jpg","AzureSaturn","CC0"],["iPhone 16 Pro Max","IPhone 16 Pro Max Desert Titanium Rear.png","Padgriffin","CC BY 4.0"],["iPhone 16 Pro","IPhone 16 Pro series.jpg","Jakub CA","CC BY 4.0"],["iPhone 16","Back view of iPhone 16 Ultramarine.jpg","メイド理世","CC BY-SA 4.0"],["iPhone 15 Pro Max","IPhone Pro (Max).jpg","Ka Kit Pang","CC BY-SA 4.0"],["iPhone 15 Pro","Apple iPhone 15 Pro.jpg","IPHONE 15","CC BY-SA 4.0"],["iPhone 15","Back of iPhone 15.jpg","ThePhotoGraphIc","CC BY-SA 4.0"],["AirPods Pro","AirPods Pro (2nd generation).jpg","Hajoon0102","CC BY-SA 4.0"],["AirPods Max","Apple airpods max with case.jpg","Arne Müseler","CC BY-SA 3.0 DE"],["iPad Pro","M4 iPad Pro series - 1.jpg","Kyu3a","CC BY-SA 4.0"],["Galaxy Book4","Samsung Galaxy Book.jpg","Ben Miller","CC BY 2.0"]];

export function legal(view, { page }) {
  if (page === 'credits') {
    setTitle('Crédits photos');
    view.innerHTML = String(html`${pageHead('Crédits photos', '#/about')}<div class="card narrow product-desc">
      <p>Photos de produits issues de Wikimedia Commons, sous licences libres, recadrées au format carré.</p>
      <ul>${CREDITS.map(([p, file, author, lic]) => html`<li><strong>${p}</strong> – <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}" target="_blank" rel="noopener">${author}</a>, ${lic}</li>`)}</ul>
    </div>${footer()}`);
    return;
  }
  if (page === 'privacy') {
    setTitle('Confidentialité');
    view.innerHTML = String(html`${pageHead('Politique de confidentialité', '#/settings/privacy')}<div class="card narrow product-desc">${DRAFT}
      <h2>Données collectées</h2>
      <p>Compte : nom d’utilisateur, e-mail, mot de passe (stocké uniquement sous forme chiffrée irréversible), prénom, nom, téléphone, photo de profil facultative. Commandes : nom, téléphone, adresse de livraison, articles, montants. Sécurité : historique des connexions (date, adresse IP, navigateur). Personnalisation (désactivable) : recherches et produits consultés.</p>
      <h2>Utilisation</h2>
      <p>Gérer votre compte, traiter et livrer vos commandes, vérifier les paiements Wave, protéger votre compte (alertes de sécurité), proposer des recommandations si vous l’avez accepté. Aucune donnée n’est vendue. Les offres commerciales ne sont envoyées qu’avec votre consentement explicite.</p>
      <h2>Partage</h2>
      <p>Les vendeurs reçoivent le nom, le téléphone et l’adresse de livraison uniquement pour les commandes payées contenant leurs produits. Le paiement est traité par Wave, qui applique sa propre politique de confidentialité.</p>
      <h2>Cookies</h2>
      <p>Un seul cookie, strictement nécessaire : la session de connexion. Les préférences d’affichage et le panier visiteur sont gardés dans votre navigateur. Aucun cookie publicitaire ni de mesure d’audience.</p>
      <h2>Vos droits</h2>
      <p>Depuis Paramètres : consulter et modifier vos informations, exporter vos données, effacer votre historique, retirer vos consentements, supprimer votre compte. Les commandes sont conservées de façon anonyme pour les obligations comptables.</p>
    </div>${footer()}`);
    return;
  }
  setTitle('Conditions d’utilisation');
  view.innerHTML = String(html`${pageHead('Conditions générales d’utilisation', '#/settings/help')}<div class="card narrow product-desc">${DRAFT}
    <h2>Objet</h2><p>Azriel Paradise met en relation des acheteurs avec des produits proposés par la plateforme et par des vendeurs validés. La livraison est disponible en Côte d’Ivoire.</p>
    <h2>Compte</h2><p>Vous êtes responsable de la confidentialité de votre mot de passe. Un compte peut être suspendu ou banni en cas de fraude, d’abus ou de non-respect des présentes conditions.</p>
    <h2>Commandes et prix</h2><p>Les prix sont indiqués en FCFA. Le total (articles et frais de livraison selon le mode choisi) est calculé par nos serveurs au moment de la commande. Une commande est confirmée après vérification du paiement Wave. Elle peut être annulée tant qu’elle est en attente de paiement.</p>
    <h2>Livraison</h2><p>Délais indicatifs : Avion Premium 3–7 jours, Avion Économique 10–30 jours (sans téléphones ni ordinateurs), Bateau Premium 30–45 jours, Bateau Économique 45–60 jours.</p>
    <h2>Vendeurs</h2><p>Les boutiques sont ouvertes après validation par l’administration. Le vendeur garantit l’exactitude de ses annonces et le respect des lois applicables, notamment en matière de propriété intellectuelle et de contrefaçon. L’administration peut masquer ou bloquer une annonce.</p>
    <h2>Assistance</h2><p>Support via WhatsApp et via « Signaler un problème » dans Paramètres > Aide.</p>
  </div>${footer()}`);
}
