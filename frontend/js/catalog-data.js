// FICHIER GENERE par backend/scripts/build-frontend.js : ne pas modifier a la main.
// Catalogue de base (identique au premier remplissage de la base de donnees).
export const CATALOG = {
  "version": "2.0.0",
  "supportWhatsapp": "2250103434830",
  "categories": [
    {
      "id": 1,
      "slug": "sneakers",
      "name": "Sneakers & Baskets",
      "position": 1,
      "active": 1,
      "product_count": 2
    },
    {
      "id": 2,
      "slug": "montres-bijoux",
      "name": "Montres & Bijoux",
      "position": 2,
      "active": 1,
      "product_count": 2
    },
    {
      "id": 3,
      "slug": "iphone-apple",
      "name": "iPhone & Apple",
      "position": 3,
      "active": 1,
      "product_count": 10
    },
    {
      "id": 4,
      "slug": "samsung",
      "name": "Samsung",
      "position": 4,
      "active": 1,
      "product_count": 1
    }
  ],
  "products": [
    {
      "id": 1,
      "title": "B30 – Vendor",
      "category": "sneakers",
      "subcategory": "ordinary",
      "brand": "Générique",
      "price": 7990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "Sneakers B30 – Design streetwear premium, cuir synthétique haute qualité, semelle amortissante épaisse, look futuriste inspiré des plus grandes marques. Parfait pour un usage quotidien ou revente. Tailles 40-45 disponibles.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/10/B30-blanche-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/10/B30-blanche-1024x1024.png"
        }
      ],
      "weight": 1,
      "length": 33,
      "width": 22,
      "height": 12,
      "seller": null
    },
    {
      "id": 2,
      "title": "B22 – Vendor",
      "category": "sneakers",
      "subcategory": "ordinary",
      "brand": "Générique",
      "price": 7990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "Baskets B22 – Mesh respirant ultra-léger, semelle en caoutchouc antidérapante, design moderne bleu/gris, confort exceptionnel. Idéal pour le sport ou le style casual.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/10/B22-bleu-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/10/B22-bleu-1024x1024.png"
        }
      ],
      "weight": 1,
      "length": 33,
      "width": 22,
      "height": 12,
      "seller": null
    },
    {
      "id": 3,
      "title": "Rolex – Vendor",
      "category": "montres-bijoux",
      "subcategory": "restricted",
      "brand": "Rolex",
      "price": 29990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "Montre Rolex réplique premium – Boîtier acier inoxydable 316L, verre saphir anti-rayures, mouvement automatique japonais précis, étanchéité 100m, bracelet ajustable. Look luxe discret et élégant.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/10/rolex-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/10/rolex-1024x1024.png"
        }
      ],
      "weight": 0.15,
      "length": 10,
      "width": 10,
      "height": 5,
      "seller": null
    },
    {
      "id": 4,
      "title": "Bracelet LV – Vendor",
      "category": "montres-bijoux",
      "subcategory": "ordinary",
      "brand": "Louis Vuitton",
      "price": 4990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "Bracelet style Louis Vuitton – Cuir véritable de qualité, logo gravé métallique, fermoir robuste en acier, finition premium. Taille ajustable 18-22 cm.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/10/bracelet-LV-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/10/bracelet-LV-1024x1024.png"
        }
      ],
      "weight": 0.05,
      "length": 20,
      "width": 5,
      "height": 5,
      "seller": null
    },
    {
      "id": 5,
      "title": "MacBook Pro M4 – Vendor",
      "category": "iphone-apple",
      "subcategory": "computer",
      "brand": "Apple",
      "price": 39990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "MacBook Pro 14\" M4 – Écran Liquid Retina XDR 3024×1964, puce Apple M4 (10 cœurs CPU / 10 cœurs GPU), 16 Go RAM unifiée, 512 Go SSD ultra-rapide, autonomie jusqu’à 22 heures, caméra 12 Mpx Center Stage, système audio 6 haut-parleurs Spatial Audio, Thunderbolt 5, Wi-Fi 6E, Touch ID.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/10105_shopify_image_9F410D90-2A18-44B5-ADFC-4A4B8E5166C8-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/10105_shopify_image_9F410D90-2A18-44B5-ADFC-4A4B8E5166C8-1024x1024.png"
        }
      ],
      "weight": 1.55,
      "length": 31.26,
      "width": 22.12,
      "height": 1.55,
      "seller": null
    },
    {
      "id": 6,
      "title": "iPhone 16 Pro Max – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 23990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 16 Pro Max 6.9\" – Super Retina XDR OLED, puce A18 Pro, triple caméra 48 Mpx Fusion + ultra grand-angle + téléobjectif 5x optique, bouton Capture, Ceramic Shield, IP68, Face ID, USB-C, autonomie jusqu’à 33 heures vidéo, couleurs titane (Noir, Blanc, Naturel, Desert).",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/10104_shopify_image_y8uo7.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/10104_shopify_image_y8uo7.png"
        }
      ],
      "weight": 0.227,
      "length": 16.3,
      "width": 7.76,
      "height": 0.83,
      "seller": null
    },
    {
      "id": 7,
      "title": "iPhone 16 Pro – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 19990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 16 Pro 6.3\" – Super Retina XDR, puce A18 Pro, triple caméra 48 Mpx, bouton Action + Capture, cadre titane, IP68, autonomie exceptionnelle, design premium.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/10060_shopify_image_738431C1-19C1-4689-838B-39D3CA00BB86-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/10060_shopify_image_738431C1-19C1-4689-838B-39D3CA00BB86-1024x1024.png"
        }
      ],
      "weight": 0.199,
      "length": 14.96,
      "width": 7.15,
      "height": 0.83,
      "seller": null
    },
    {
      "id": 8,
      "title": "iPhone 16 – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 17990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 16 6.1\" – Super Retina XDR, puce A18, double caméra 48 Mpx Fusion, bouton Capture, Ceramic Shield, IP68, couleurs vibrantes, USB-C.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/10030_shopify_image_iphone16-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/10030_shopify_image_iphone16-1024x1024.png"
        }
      ],
      "weight": 0.17,
      "length": 14.76,
      "width": 7.16,
      "height": 0.78,
      "seller": null
    },
    {
      "id": 9,
      "title": "iPhone 15 Pro Max – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 18990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 15 Pro Max 6.7\" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, USB-C, longue autonomie.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/10005_shopify_image_j.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/10005_shopify_image_j.png"
        }
      ],
      "weight": 0.221,
      "length": 15.99,
      "width": 7.67,
      "height": 0.83,
      "seller": null
    },
    {
      "id": 10,
      "title": "iPhone 15 – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 15990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 15 6.1\" – Super Retina XDR, puce A16 Bionic, double caméra 48 Mpx, Dynamic Island, USB-C, design élégant.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/9998_shopify_image_y.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/9998_shopify_image_y.png"
        }
      ],
      "weight": 0.171,
      "length": 14.76,
      "width": 7.16,
      "height": 0.78,
      "seller": null
    },
    {
      "id": 11,
      "title": "iPhone 15 Pro – Vendor",
      "category": "iphone-apple",
      "subcategory": "phone",
      "brand": "Apple",
      "price": 17990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPhone 15 Pro 6.1\" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, performances gaming.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/iphone-15-pro-noir-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/iphone-15-pro-noir-1024x1024.png"
        }
      ],
      "weight": 0.187,
      "length": 14.66,
      "width": 7.06,
      "height": 0.83,
      "seller": null
    },
    {
      "id": 12,
      "title": "AirPods Pro – Vendor",
      "category": "iphone-apple",
      "subcategory": "restricted",
      "brand": "Apple",
      "price": 4990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "AirPods Pro 2 – Réduction active du bruit 2x plus efficace, mode Transparence adaptative, Audio spatial personnalisé, puce H2, 6h autonomie avec ANC (30h avec boîtier), recharge MagSafe/USB-C, résistance à la transpiration IP54.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/9993_shopify_image_Air.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/9993_shopify_image_Air.png"
        }
      ],
      "weight": 0.061,
      "length": 6.06,
      "width": 4.52,
      "height": 2.17,
      "seller": null
    },
    {
      "id": 13,
      "title": "AirPods Max – Vendor",
      "category": "iphone-apple",
      "subcategory": "restricted",
      "brand": "Apple",
      "price": 9990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "AirPods Max – Casque premium, réduction active du bruit, Audio spatial, puce H1 double, 20h autonomie, design aluminium anodisé, coussinets mémoire de forme, commande numérique couronne digitale.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/08/9992_shopify_image_p_9f171fc5-a085-4aea-af9f-47af2da51174.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/08/9992_shopify_image_p_9f171fc5-a085-4aea-af9f-47af2da51174.png"
        }
      ],
      "weight": 0.385,
      "length": 18.73,
      "width": 16.86,
      "height": 8.34,
      "seller": null
    },
    {
      "id": 14,
      "title": "iPad Pro – Vendor",
      "category": "iphone-apple",
      "subcategory": "computer",
      "brand": "Apple",
      "price": 11990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "iPad Pro 11\" ou 13\" – Écran Ultra Retina XDR Tandem OLED, puce M4, stockage jusqu’à 2 To, caméra 12 Mpx ultra grand-angle, Wi-Fi 6E, Thunderbolt/USB 4, compatible Apple Pencil Pro et Magic Keyboard.",
      "image_url": "https://resellparadise.fr/wp-content/uploads/2025/10/ipad-noir-1024x1024.png",
      "images": [
        {
          "id": null,
          "url": "https://resellparadise.fr/wp-content/uploads/2025/10/ipad-noir-1024x1024.png"
        }
      ],
      "weight": 0.68,
      "length": 28.06,
      "width": 21.49,
      "height": 0.64,
      "seller": null
    },
    {
      "id": 15,
      "title": "Galaxy Book4 – Vendor",
      "category": "samsung",
      "subcategory": "computer",
      "brand": "Samsung",
      "price": 24990,
      "old_price": null,
      "is_promo": 0,
      "stock": 10,
      "in_stock": 1,
      "status": "active",
      "description": "Samsung Galaxy Book4 – Ordinateur portable fin et léger, écran lumineux, autonomie journée complète.",
      "image_url": null,
      "images": [],
      "weight": 0,
      "length": 0,
      "width": 0,
      "height": 0,
      "seller": null
    }
  ],
  "shippingModes": [
    {
      "id": "avion-premium",
      "label": "Avion Premium (Express) – 3 à 7 jours",
      "forbidsDevices": false
    },
    {
      "id": "avion-economique",
      "label": "Avion Économique – 10 à 30 jours",
      "forbidsDevices": true
    },
    {
      "id": "bateau-economique",
      "label": "Bateau Économique – 45 à 60 jours",
      "forbidsDevices": false
    },
    {
      "id": "bateau-premium",
      "label": "Bateau Premium – 30 à 45 jours",
      "forbidsDevices": false
    }
  ]
};
