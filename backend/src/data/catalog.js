/**
 * src/data/catalog.js
 * ----------------------------------------------------------------------------
 * Catalogue de depart d'Azriel Paradise.
 *
 * Ces donnees reprennent EXACTEMENT les produits de l'ancienne page
 * (index-legacy.html) : titres, prix, images, poids et dimensions (utilises
 * pour le calcul des frais de livraison) et descriptions completes. Le
 * Galaxy Book4 provient du catalogue du premier backend.
 *
 * Utilise uniquement :
 *   - pour remplir une base vide (productRepository.seedIfEmpty) ;
 *   - pour completer, sans rien ecraser, les produits deja presents dont il
 *     manque l'image ou les dimensions (migration 3).
 *
 * `stock` : l'ancienne page affichait "En stock" pour tout le catalogue sans
 * quantite reelle. Une valeur initiale de 10 est posee pour que la
 * verification de stock fonctionne ; ajustez-la depuis l'administration.
 * ----------------------------------------------------------------------------
 */

export const IMG = 'https://resellparadise.fr/wp-content/uploads';

export const CATEGORIES = [
  { slug: 'sneakers', name: 'Sneakers & Baskets', position: 1 },
  { slug: 'montres-bijoux', name: 'Montres & Bijoux', position: 2 },
  { slug: 'iphone-apple', name: 'iPhone & Apple', position: 3 },
  { slug: 'samsung', name: 'Samsung', position: 4 }
];

export const PRODUCTS = [
  {
    title: 'B30 – Vendor', category: 'sneakers', subcategory: 'ordinary', brand: 'Générique', price: 7990,
    image_url: `${IMG}/2025/10/B30-blanche-1024x1024.png`, weight: 1, length: 33, width: 22, height: 12,
    description: 'Sneakers B30 – Design streetwear premium, cuir synthétique haute qualité, semelle amortissante épaisse, look futuriste inspiré des plus grandes marques. Parfait pour un usage quotidien ou revente. Tailles 40-45 disponibles.'
  },
  {
    title: 'B22 – Vendor', category: 'sneakers', subcategory: 'ordinary', brand: 'Générique', price: 7990,
    image_url: `${IMG}/2025/10/B22-bleu-1024x1024.png`, weight: 1, length: 33, width: 22, height: 12,
    description: 'Baskets B22 – Mesh respirant ultra-léger, semelle en caoutchouc antidérapante, design moderne bleu/gris, confort exceptionnel. Idéal pour le sport ou le style casual.'
  },
  {
    // Masque par defaut : decrit comme une replique d'une marque deposee (risque de contrefacon).
    // A verifier puis publier manuellement depuis l'administration si la vente est legale.
    status: 'hidden',
    title: 'Rolex – Vendor', category: 'montres-bijoux', subcategory: 'restricted', brand: 'Rolex', price: 29990,
    image_url: `${IMG}/2025/10/rolex-1024x1024.png`, weight: 0.15, length: 10, width: 10, height: 5,
    description: 'Montre Rolex réplique premium – Boîtier acier inoxydable 316L, verre saphir anti-rayures, mouvement automatique japonais précis, étanchéité 100m, bracelet ajustable. Look luxe discret et élégant.'
  },
  {
    status: 'hidden', // meme raison : imitation d'une marque deposee, a verifier avant publication
    title: 'Bracelet LV – Vendor', category: 'montres-bijoux', subcategory: 'ordinary', brand: 'Louis Vuitton', price: 4990,
    image_url: `${IMG}/2025/10/bracelet-LV-1024x1024.png`, weight: 0.05, length: 20, width: 5, height: 5,
    description: 'Bracelet style Louis Vuitton – Cuir véritable de qualité, logo gravé métallique, fermoir robuste en acier, finition premium. Taille ajustable 18-22 cm.'
  },
  {
    title: 'MacBook Pro M4 – Vendor', category: 'iphone-apple', subcategory: 'computer', brand: 'Apple', price: 39990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/macbook-pro-m4.jpg', weight: 1.55, length: 31.26, width: 22.12, height: 1.55,
    description: 'MacBook Pro 14" M4 – Écran Liquid Retina XDR 3024×1964, puce Apple M4 (10 cœurs CPU / 10 cœurs GPU), 16 Go RAM unifiée, 512 Go SSD ultra-rapide, autonomie jusqu’à 22 heures, caméra 12 Mpx Center Stage, système audio 6 haut-parleurs Spatial Audio, Thunderbolt 5, Wi-Fi 6E, Touch ID.'
  },
  {
    title: 'iPhone 16 Pro Max – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 23990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-16-pro-max.jpg', weight: 0.227, length: 16.3, width: 7.76, height: 0.83,
    description: 'iPhone 16 Pro Max 6.9" – Super Retina XDR OLED, puce A18 Pro, triple caméra 48 Mpx Fusion + ultra grand-angle + téléobjectif 5x optique, bouton Capture, Ceramic Shield, IP68, Face ID, USB-C, autonomie jusqu’à 33 heures vidéo, couleurs titane (Noir, Blanc, Naturel, Desert).'
  },
  {
    title: 'iPhone 16 Pro – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 19990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-16-pro.jpg', weight: 0.199, length: 14.96, width: 7.15, height: 0.83,
    description: 'iPhone 16 Pro 6.3" – Super Retina XDR, puce A18 Pro, triple caméra 48 Mpx, bouton Action + Capture, cadre titane, IP68, autonomie exceptionnelle, design premium.'
  },
  {
    title: 'iPhone 16 – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 17990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-16.jpg', weight: 0.17, length: 14.76, width: 7.16, height: 0.78,
    description: 'iPhone 16 6.1" – Super Retina XDR, puce A18, double caméra 48 Mpx Fusion, bouton Capture, Ceramic Shield, IP68, couleurs vibrantes, USB-C.'
  },
  {
    title: 'iPhone 15 Pro Max – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 18990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-15-pro-max.jpg', weight: 0.221, length: 15.99, width: 7.67, height: 0.83,
    description: 'iPhone 15 Pro Max 6.7" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, USB-C, longue autonomie.'
  },
  {
    title: 'iPhone 15 – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 15990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-15.jpg', weight: 0.171, length: 14.76, width: 7.16, height: 0.78,
    description: 'iPhone 15 6.1" – Super Retina XDR, puce A16 Bionic, double caméra 48 Mpx, Dynamic Island, USB-C, design élégant.'
  },
  {
    title: 'iPhone 15 Pro – Vendor', category: 'iphone-apple', subcategory: 'phone', brand: 'Apple', price: 17990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/iphone-15-pro.jpg', weight: 0.187, length: 14.66, width: 7.06, height: 0.83,
    description: 'iPhone 15 Pro 6.1" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, performances gaming.'
  },
  {
    title: 'AirPods Pro – Vendor', category: 'iphone-apple', subcategory: 'restricted', brand: 'Apple', price: 4990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/airpods-pro.jpg', weight: 0.061, length: 6.06, width: 4.52, height: 2.17,
    description: 'AirPods Pro 2 – Réduction active du bruit 2x plus efficace, mode Transparence adaptative, Audio spatial personnalisé, puce H2, 6h autonomie avec ANC (30h avec boîtier), recharge MagSafe/USB-C, résistance à la transpiration IP54.'
  },
  {
    title: 'AirPods Max – Vendor', category: 'iphone-apple', subcategory: 'restricted', brand: 'Apple', price: 9990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/airpods-max.jpg', weight: 0.385, length: 18.73, width: 16.86, height: 8.34,
    description: 'AirPods Max – Casque premium, réduction active du bruit, Audio spatial, puce H1 double, 20h autonomie, design aluminium anodisé, coussinets mémoire de forme, commande numérique couronne digitale.'
  },
  {
    title: 'iPad Pro – Vendor', category: 'iphone-apple', subcategory: 'computer', brand: 'Apple', price: 11990,
    image_url: 'https://azriel-paradise.netlify.app/img/products/ipad-pro.jpg', weight: 0.68, length: 28.06, width: 21.49, height: 0.64,
    description: 'iPad Pro 11" ou 13" – Écran Ultra Retina XDR Tandem OLED, puce M4, stockage jusqu’à 2 To, caméra 12 Mpx ultra grand-angle, Wi-Fi 6E, Thunderbolt/USB 4, compatible Apple Pencil Pro et Magic Keyboard.'
  },
  {
    title: 'Galaxy Book4 – Vendor', category: 'samsung', subcategory: 'computer', brand: 'Samsung', price: 24990,
    // Pas d'image ni de dimensions connues : a completer depuis l'administration.
    // (Ordinateur : frais de livraison forfaitaires, les dimensions n'entrent pas dans le calcul.)
    image_url: 'https://azriel-paradise.netlify.app/img/products/galaxy-book4.jpg', weight: 0, length: 0, width: 0, height: 0,
    description: 'Samsung Galaxy Book4 – Ordinateur portable fin et léger, écran lumineux, autonomie journée complète.'
  }
];

export const INITIAL_STOCK = 10;

