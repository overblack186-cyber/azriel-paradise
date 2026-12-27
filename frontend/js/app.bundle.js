// FICHIER GENERE par "npm run build:front" a partir de frontend/js/*.js : ne pas modifier a la main.
(() => {
  // ../frontend/js/icons.js
  var P = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-5.5h5V20"/>',
    heart: '<path d="M20.8 8.7c0 5.4-8.8 10.1-8.8 10.1S3.2 14.1 3.2 8.7A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.6Z"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.6l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2l1.6-6.8H6"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.1-6 7-6s6.2 2 7 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.2-4.2"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l1.6 2H4.4Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6Z"/>',
    bag: '<path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    store: '<path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5.5 12v8h13v-8"/><path d="M10 20v-4.5h4V20"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6"/><circle cx="12" cy="17" r=".6"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.8M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    truck: '<path d="M3 6h11v10H3Z"/><path d="M14 9.5h4l3 3.5v3h-7Z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18"/>',
    chat: '<path d="M4 5h16v11H8l-4 4Z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    mapPin: '<path d="M12 21s-7-6.3-7-11.5a7 7 0 0 1 14 0C19 14.7 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    camera: '<path d="M4 8h3l2-2.5h6L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
    laptop: '<rect x="4.5" y="5" width="15" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
    watch: '<circle cx="12" cy="12" r="5.5"/><path d="M12 9.5V12l1.5 1.5M9 6.5 9.6 3h4.8l.6 3.5M9 17.5l.6 3.5h4.8l.6-3.5"/>',
    shoe: '<path d="M3 16.5V11l4-1 3 3 4-.5 6.5 2a1.5 1.5 0 0 1 1 1.4v.6Z"/><path d="M3 19h19"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 2.8-5.2 6-5.2s5.4 1.8 6 5.2"/><path d="M16 5.5a3 3 0 0 1 0 6M18.5 14.6c1.4.7 2.3 2.4 2.5 4.9"/>',
    wave: '<path d="M2 13c2.5 0 2.5-4 5-4s2.5 6 5 6 2.5-6 5-6 2.5 4 5 4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    text: '<path d="M4 7V5h11v2M9.5 5v14M7.5 19h4"/><path d="M14 13v-1.5h7V13M17.5 11.5V19M16 19h3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l2 2M15 8l2 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4"/>',
    zap: '<path d="M13 3 4 14h7l-1 7 9-11h-7Z"/>'
  };
  function icon(name, cls = "") {
    const body = P[name] || P.info;
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
  }
  function hydrateIcons(root = document) {
    root.querySelectorAll("[data-icon]").forEach((el) => {
      if (!el.dataset.iconDone) {
        el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
        el.dataset.iconDone = "1";
      }
    });
  }
  var categoryIcon = (p) => {
    if (p.subcategory === "phone") return "phone";
    if (p.subcategory === "computer") return "laptop";
    if (p.category === "montres-bijoux") return "watch";
    if (p.category === "sneakers") return "shoe";
    return "bag";
  };

  // ../frontend/js/catalog-data.js
  var CATALOG = {
    "version": "3.0.0",
    "supportWhatsapp": "2250173176867",
    "categories": [
      {
        "id": 1,
        "slug": "sneakers",
        "name": "Sneakers & Baskets",
        "position": 1,
        "active": true,
        "product_count": 2
      },
      {
        "id": 2,
        "slug": "montres-bijoux",
        "name": "Montres & Bijoux",
        "position": 2,
        "active": true,
        "product_count": 0
      },
      {
        "id": 3,
        "slug": "iphone-apple",
        "name": "iPhone & Apple",
        "position": 3,
        "active": true,
        "product_count": 10
      },
      {
        "id": 4,
        "slug": "samsung",
        "name": "Samsung",
        "position": 4,
        "active": true,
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
        "description": 'MacBook Pro 14" M4 – Écran Liquid Retina XDR 3024×1964, puce Apple M4 (10 cœurs CPU / 10 cœurs GPU), 16 Go RAM unifiée, 512 Go SSD ultra-rapide, autonomie jusqu’à 22 heures, caméra 12 Mpx Center Stage, système audio 6 haut-parleurs Spatial Audio, Thunderbolt 5, Wi-Fi 6E, Touch ID.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/macbook-pro-m4.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/macbook-pro-m4.jpg"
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
        "description": 'iPhone 16 Pro Max 6.9" – Super Retina XDR OLED, puce A18 Pro, triple caméra 48 Mpx Fusion + ultra grand-angle + téléobjectif 5x optique, bouton Capture, Ceramic Shield, IP68, Face ID, USB-C, autonomie jusqu’à 33 heures vidéo, couleurs titane (Noir, Blanc, Naturel, Desert).',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-16-pro-max.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-16-pro-max.jpg"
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
        "description": 'iPhone 16 Pro 6.3" – Super Retina XDR, puce A18 Pro, triple caméra 48 Mpx, bouton Action + Capture, cadre titane, IP68, autonomie exceptionnelle, design premium.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-16-pro.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-16-pro.jpg"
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
        "description": 'iPhone 16 6.1" – Super Retina XDR, puce A18, double caméra 48 Mpx Fusion, bouton Capture, Ceramic Shield, IP68, couleurs vibrantes, USB-C.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-16.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-16.jpg"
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
        "description": 'iPhone 15 Pro Max 6.7" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, USB-C, longue autonomie.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-15-pro-max.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-15-pro-max.jpg"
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
        "description": 'iPhone 15 6.1" – Super Retina XDR, puce A16 Bionic, double caméra 48 Mpx, Dynamic Island, USB-C, design élégant.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-15.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-15.jpg"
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
        "description": 'iPhone 15 Pro 6.1" – Super Retina XDR, puce A17 Pro, triple caméra 48 Mpx, titane, bouton Action, performances gaming.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/iphone-15-pro.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/iphone-15-pro.jpg"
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
        "image_url": "https://azriel-paradise.netlify.app/img/products/airpods-pro.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/airpods-pro.jpg"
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
        "image_url": "https://azriel-paradise.netlify.app/img/products/airpods-max.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/airpods-max.jpg"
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
        "description": 'iPad Pro 11" ou 13" – Écran Ultra Retina XDR Tandem OLED, puce M4, stockage jusqu’à 2 To, caméra 12 Mpx ultra grand-angle, Wi-Fi 6E, Thunderbolt/USB 4, compatible Apple Pencil Pro et Magic Keyboard.',
        "image_url": "https://azriel-paradise.netlify.app/img/products/ipad-pro.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/ipad-pro.jpg"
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
        "image_url": "https://azriel-paradise.netlify.app/img/products/galaxy-book4.jpg",
        "images": [
          {
            "id": null,
            "url": "https://azriel-paradise.netlify.app/img/products/galaxy-book4.jpg"
          }
        ],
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

  // ../frontend/js/offline.js
  var OFFLINE = typeof location !== "undefined" && (location.protocol === "file:" || new URLSearchParams(location.search).has("apercu"));
  var OFFLINE_MESSAGE = "Mode aperçu : cette fonction (comptes, connexion, favoris, commandes, paiement, administration) nécessite la version en ligne d’Azriel Paradise.";
  var norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  function publicProducts() {
    return CATALOG.products;
  }
  function offlineRequest(method, url) {
    const u = new URL(url, "http://apercu.local");
    const path = u.pathname;
    const q = u.searchParams;
    if (method === "GET") {
      if (path === "/api/auth/me") return { status: 200, body: { ok: true, user: null } };
      if (path === "/api/info") {
        return { status: 200, body: {
          ok: true,
          version: CATALOG.version,
          supportWhatsapp: CATALOG.supportWhatsapp,
          supportEmail: null,
          offline: true,
          features: { emailReset: false, waveApi: false, twoFactor: false, pushNotifications: false, emailNotifications: false, savedPaymentMethods: false },
          languages: ["fr"],
          currencies: ["XOF"],
          country: "CI"
        } };
      }
      if (path === "/api/products/categories") return { status: 200, body: { categories: CATALOG.categories } };
      if (path === "/api/products") {
        let products = publicProducts();
        const cat = q.get("category");
        if (cat && cat !== "all") products = products.filter((p) => p.category === cat);
        if (q.get("promo") === "true") products = products.filter((p) => p.is_promo || p.old_price);
        return { status: 200, body: { products } };
      }
      const item = path.match(/^\/api\/products\/item\/(\d+)$/);
      if (item) {
        const product2 = publicProducts().find((p) => p.id === Number(item[1]));
        if (!product2) return { status: 404, body: { ok: false, error: "Produit introuvable." } };
        const related = publicProducts().filter((p) => p.category === product2.category && p.id !== product2.id).slice(0, 4);
        return { status: 200, body: { product: product2, related } };
      }
      if (path === "/api/search") {
        const terms = norm(q.get("q")).split(/\s+/).filter(Boolean);
        const results = publicProducts().filter((p) => {
          const hay = norm(`${p.title} ${p.brand} ${p.category} ${p.description}`);
          return terms.every((t) => hay.includes(t));
        });
        return { status: 200, body: { results, count: results.length, correctedFrom: null, effectiveQuery: q.get("q") } };
      }
      if (path === "/api/orders/shipping-modes") return { status: 200, body: { ok: true, modes: CATALOG.shippingModes } };
      if (path === "/api/payments/config") return { status: 200, body: { ok: true, mode: "manual", manual: { payUrl: null, whatsappNumber: CATALOG.supportWhatsapp } } };
    }
    if (method === "POST" && path === "/api/memory/viewed") return { status: 200, body: { ok: true, skipped: true } };
    if (method === "POST" && path === "/api/auth/logout") return { status: 200, body: { ok: true } };
    return { status: 503, body: { ok: false, code: "OFFLINE_PREVIEW", error: OFFLINE_MESSAGE } };
  }

  // ../frontend/js/api.js
  var ApiError = class extends Error {
    constructor(status, body) {
      super(body && body.error || (status === 0 ? "Connexion au serveur impossible. Vérifiez votre réseau." : `Erreur ${status}`));
      this.status = status;
      this.code = body && body.code;
      this.fields = body && body.fields || null;
    }
  };
  var listeners = /* @__PURE__ */ new Set();
  function onUnauthorized(fn) {
    listeners.add(fn);
  }
  async function api(method, url, body, { headers = {}, raw: raw2 = false } = {}) {
    if (OFFLINE) {
      const r = offlineRequest(method, url);
      if (r.status >= 400) throw new ApiError(r.status, r.body);
      if (raw2) throw new ApiError(503, { error: "Indisponible en mode aperçu." });
      return r.body;
    }
    const opts = { method, headers: { Accept: "application/json", ...headers }, credentials: "same-origin" };
    if (body instanceof FormData) {
      opts.body = body;
    } else if (body !== void 0) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(url, opts);
    } catch {
      throw new ApiError(0, null);
    }
    if (raw2) return res;
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok || data && data.ok === false) {
      if (res.status === 401 && !url.startsWith("/api/auth/")) listeners.forEach((fn) => fn());
      throw new ApiError(res.status, data);
    }
    return data || {};
  }
  var get = (url, o) => api("GET", url, void 0, o);
  var post = (url, b, o) => api("POST", url, b ?? {}, o);
  var put = (url, b, o) => api("PUT", url, b ?? {}, o);
  var patch = (url, b, o) => api("PATCH", url, b ?? {}, o);
  var del = (url, b, o) => api("DELETE", url, b, o);

  // ../frontend/js/store.js
  var state = {
    user: null,
    prefs: null,
    favoriteIds: /* @__PURE__ */ new Set(),
    cartCount: 0,
    unread: 0,
    info: null,
    categories: [],
    ready: false
  };
  var subs = /* @__PURE__ */ new Set();
  var subscribe = (fn) => {
    subs.add(fn);
    return () => subs.delete(fn);
  };
  var emit = () => subs.forEach((fn) => {
    try {
      fn(state);
    } catch (e) {
      console.error(e);
    }
  });
  var GUEST_CART = "ap_guest_cart";
  function guestCart() {
    try {
      return JSON.parse(localStorage.getItem(GUEST_CART) || "[]").filter((i) => Number.isInteger(i.productId) && i.quantity > 0);
    } catch {
      return [];
    }
  }
  function saveGuestCart(items) {
    try {
      localStorage.setItem(GUEST_CART, JSON.stringify(items));
    } catch {
    }
  }
  function setGuestQuantity(productId, quantity) {
    const items = guestCart().filter((i) => i.productId !== productId);
    if (quantity > 0) items.push({ productId, quantity: Math.min(99, quantity) });
    saveGuestCart(items);
    state.cartCount = items.reduce((s, i) => s + i.quantity, 0);
    emit();
  }
  async function loadSession() {
    try {
      const me = await get("/api/auth/me");
      applyMe(me);
    } catch {
      state.user = null;
    }
    await refreshCartCount();
    state.ready = true;
    emit();
  }
  function applyMe(me) {
    state.user = me.user || null;
    if (me.preferences) state.prefs = me.preferences;
    state.favoriteIds = new Set(me.favoriteIds || []);
    emit();
  }
  async function afterLogin(me) {
    applyMe(me);
    const items = guestCart();
    if (items.length) {
      try {
        await post("/api/cart/merge", { items });
        saveGuestCart([]);
      } catch {
      }
    }
    await refreshCartCount();
    await refreshNotifications();
  }
  function clearSession() {
    state.user = null;
    state.favoriteIds = /* @__PURE__ */ new Set();
    state.unread = 0;
    state.cartCount = guestCart().reduce((s, i) => s + i.quantity, 0);
    emit();
  }
  async function refreshCartCount() {
    if (!state.user) {
      state.cartCount = guestCart().reduce((s, i) => s + i.quantity, 0);
    } else {
      try {
        state.cartCount = (await get("/api/cart")).count;
      } catch {
      }
    }
    emit();
  }
  async function refreshNotifications() {
    if (!state.user) {
      state.unread = 0;
      emit();
      return;
    }
    try {
      state.unread = (await get("/api/account/notifications")).unread;
    } catch {
    }
    emit();
  }
  async function toggleFavorite(productId) {
    if (!state.user) {
      const e = new Error("Connectez-vous pour enregistrer vos favoris.");
      e.needLogin = true;
      throw e;
    }
    const isFav = state.favoriteIds.has(productId);
    const r = isFav ? await del(`/api/favorites/${productId}`) : await post("/api/favorites", { productId });
    state.favoriteIds = new Set(r.ids);
    emit();
    return !isFav;
  }
  async function addToCart(productId, quantity = 1) {
    if (!state.user) {
      const current = guestCart().find((i) => i.productId === productId);
      setGuestQuantity(productId, (current ? current.quantity : 0) + quantity);
      return;
    }
    const r = await post("/api/cart/items", { productId, quantity });
    state.cartCount = r.count;
    emit();
  }
  async function loadInfo() {
    if (state.info) return state.info;
    try {
      state.info = await get("/api/info");
    } catch {
      state.info = { features: {} };
    }
    return state.info;
  }
  async function loadCategories({ force = false } = {}) {
    if (!force && state.categories.length) return state.categories;
    try {
      state.categories = (await get("/api/products/categories")).categories || [];
    } catch {
    }
    return state.categories;
  }
  var hasShop = (u) => !!(u && u.sellerStatus === "approved" && (u.role === "seller" || u.role === "admin"));

  // ../frontend/js/prefs.js
  var LOCAL_KEY = "ap_display_prefs";
  var DISPLAY_KEYS = ["theme", "accent", "textSize", "highContrast", "reduceMotion", "navLabels", "dateFormat", "timezone"];
  var DEFAULTS = {
    theme: "dark",
    accent: "ocean",
    textSize: "normal",
    highContrast: false,
    reduceMotion: "system",
    navLabels: true,
    dateFormat: "short",
    timezone: "Africa/Abidjan"
  };
  function localPrefs() {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}") || {} };
    } catch {
      return { ...DEFAULTS };
    }
  }
  function saveLocal(p) {
    const subset = {};
    DISPLAY_KEYS.forEach((k) => {
      if (p[k] !== void 0) subset[k] = p[k];
    });
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(subset));
    } catch {
    }
  }
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  function applyPrefs(p) {
    const root = document.documentElement;
    const theme = p.theme === "system" ? media && media.matches ? "light" : "dark" : p.theme || "dark";
    root.dataset.theme = theme;
    root.dataset.accent = p.accent || "ocean";
    if (p.textSize && p.textSize !== "normal") root.dataset.text = p.textSize;
    else delete root.dataset.text;
    if (p.highContrast) root.dataset.contrast = "high";
    else delete root.dataset.contrast;
    if (p.reduceMotion === "on") root.dataset.motion = "reduce";
    else if (p.reduceMotion === "off") root.dataset.motion = "allow";
    else delete root.dataset.motion;
    if (p.navLabels === false) root.dataset.labels = "off";
    else delete root.dataset.labels;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === "light" ? "#eef2f9" : "#1e3a8a";
  }
  if (media && media.addEventListener) {
    media.addEventListener("change", () => {
      if ((state.prefs || localPrefs()).theme === "system") applyPrefs(state.prefs || localPrefs());
    });
  }
  function currentPrefs() {
    return state.user && state.prefs ? { ...DEFAULTS, ...state.prefs } : localPrefs();
  }
  function initPrefs() {
    const p = currentPrefs();
    if (!state.user) state.prefs = p;
    applyPrefs(p);
    saveLocal(p);
  }
  async function savePrefs(patch2) {
    const before = currentPrefs();
    const next = { ...before, ...patch2 };
    applyPrefs(next);
    if (!state.user) {
      state.prefs = next;
      saveLocal(next);
      emit();
      return next;
    }
    try {
      const r = await put("/api/account/preferences", patch2);
      state.prefs = r.preferences;
      saveLocal(r.preferences);
      applyPrefs(r.preferences);
      emit();
      return r.preferences;
    } catch (e) {
      applyPrefs(before);
      throw e;
    }
  }
  async function resetDisplayPrefs() {
    if (!state.user) {
      const next = { ...localPrefs(), ...DEFAULTS };
      state.prefs = next;
      saveLocal(next);
      applyPrefs(next);
      emit();
      return next;
    }
    const r = await post("/api/account/preferences/reset-display");
    state.prefs = r.preferences;
    saveLocal(r.preferences);
    applyPrefs(r.preferences);
    emit();
    return r.preferences;
  }

  // ../frontend/js/router.js
  var routes = [];
  function route(pattern, handler, { navKey = null } = {}) {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => {
      keys.push(k);
      return "/([^/]+)";
    }) + "/?$");
    routes.push({ re, keys, handler, navKey });
  }
  function parseHash() {
    const h = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = h.split("?");
    return { path: path || "/", query: new URLSearchParams(qs || "") };
  }
  function match(path) {
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => {
          params[k] = decodeURIComponent(m[i + 1]);
        });
        return { ...r, params };
      }
    }
    return null;
  }
  function go(hash) {
    if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = hash;
  }
  var depth = 0;
  window.addEventListener("hashchange", () => {
    depth += 1;
  });
  function back(fallback = "#/") {
    if (depth > 0 && history.length > 1) {
      depth -= 2;
      history.back();
    } else go(fallback);
  }

  // ../frontend/js/ui.js
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
  var Raw = class {
    constructor(s) {
      this.s = s;
    }
    toString() {
      return this.s;
    }
  };
  var raw = (s) => new Raw(s);
  function html(strings, ...values) {
    let out = "";
    strings.forEach((s, i) => {
      out += s;
      if (i < values.length) out += render(values[i]);
    });
    return new Raw(out);
  }
  function render(v) {
    if (v === null || v === void 0 || v === false) return "";
    if (v instanceof Raw) return v.s;
    if (Array.isArray(v)) return v.map(render).join("");
    return esc(v);
  }
  var ic = (name, cls) => raw(icon(name, cls));
  function safeImg2(url) {
    if (!url || typeof url !== "string") return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("//") || trimmed.includes("\\") || trimmed.includes("..")) return "";
    if (/^(\/)?(img|uploads)\/[a-zA-Z0-9_\-\.\/]+$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const u = new URL(trimmed);
      return ["http:", "https:"].includes(u.protocol) ? u.href : "";
    } catch {
      return "";
    }
  }
  function productImage(url, { alt = "", loading = "lazy", sizes = "(max-width: 700px) 92vw, (max-width: 1100px) 45vw, 25vw", eager = false, width = 800, height = 800, className = "" } = {}) {
    const rawSrc = safeImg2(url);
    if (!rawSrc) return "";
    const src = rawSrc.replace(/^https?:\/\/azriel-paradise\.netlify\.app(?=\/img\/products\/)/i, "");
    const load = eager ? "eager" : loading;
    const fetch2 = eager ? ' fetchpriority="high"' : loading === "lazy" ? ' fetchpriority="low"' : "";
    const cls = className ? ` class="${esc(className)}"` : "";
    const m = src.match(/^(.*\/img\/products\/)([^\/?#]+)\.jpg(?:[?#].*)?$/i);
    if (m) {
      const base = m[1] + m[2];
      const jpg = src;
      const avif = `${base}-480.avif 480w, ${base}-800.avif 800w`;
      const webp = `${base}-480.webp 480w, ${base}-800.webp 800w`;
      const jpgSet = `${base}-480.jpg 480w, ${jpg} 800w`;
      return `<picture><source type="image/avif" srcset="${avif}" sizes="${esc(sizes)}"><source type="image/webp" srcset="${webp}" sizes="${esc(sizes)}"><img src="${esc(jpg)}" srcset="${esc(jpgSet)}" sizes="${esc(sizes)}" alt="${esc(alt)}" loading="${load}" decoding="async"${fetch2} width="${width}" height="${height}"${cls}></picture>`;
    }
    return `<img src="${esc(src)}" alt="${esc(alt)}" loading="${load}" decoding="async"${fetch2} width="${width}" height="${height}"${cls}>`;
  }
  var fcfa = (n) => `${Number(n || 0).toLocaleString("fr-FR")} FCFA`;
  function fmtDate(sqlDate, { time = true } = {}) {
    if (!sqlDate) return "";
    const d = /* @__PURE__ */ new Date(String(sqlDate).replace(" ", "T") + (String(sqlDate).includes("Z") || String(sqlDate).includes("+") ? "" : "Z"));
    if (Number.isNaN(d.getTime())) return String(sqlDate);
    const p = state.prefs || {};
    const opts = { timeZone: p.timezone || "Africa/Abidjan" };
    if (p.dateFormat === "long") {
      opts.dateStyle = "full";
      if (time) opts.timeStyle = "short";
    } else {
      opts.dateStyle = "short";
      if (time) opts.timeStyle = "short";
    }
    try {
      return new Intl.DateTimeFormat("fr-FR", opts).format(d);
    } catch {
      return d.toLocaleString("fr-FR");
    }
  }
  var initials = (u) => {
    const s = u && (u.firstName || u.name || u.username) || "?";
    const l = u && u.lastName || "";
    return (s[0] + (l[0] || s[1] || "")).toUpperCase();
  };
  function avatarHtml(u, cls = "") {
    const src = u && safeImg2(u.avatarUrl);
    return html`<span class="avatar ${cls}">${src ? html`<img src="${src}" alt="" loading="lazy" decoding="async" width="92" height="92">` : initials(u)}</span>`;
  }
  function toast(message, type = "success", ms = 3800) {
    const box = document.getElementById("toasts");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.innerHTML = String(html`${ic(type === "error" ? "info" : "check")}<span class="msg">${message}</span><button class="remove-x" type="button" aria-label="Fermer la notification">${ic("x")}</button>`);
    const close = () => el.remove();
    el.querySelector("button").addEventListener("click", close);
    box.appendChild(el);
    setTimeout(close, ms);
  }
  var toastError = (err) => toast(err && err.message ? err.message : "Une erreur est survenue.", "error", 6e3);
  var lastFocus = null;
  function openModal(content, { label = "Fenêtre", onClose } = {}) {
    lastFocus = document.activeElement;
    const root = document.getElementById("modalRoot");
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.innerHTML = String(html`<div class="modal-box" role="dialog" aria-modal="true" aria-label="${label}">${content}</div>`);
    root.appendChild(wrap);
    document.body.style.overflow = "hidden";
    const close = () => {
      wrap.remove();
      if (!root.children.length) document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      if (onClose) onClose();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("click", (e) => {
      if (e.target === wrap || e.target.closest("[data-close]")) close();
    });
    const first = wrap.querySelector("input, select, textarea, button:not([data-close])") || wrap.querySelector("button");
    if (first) setTimeout(() => first.focus(), 30);
    return { el: wrap, close };
  }
  function confirmDialog({ title, message, confirmLabel = "Confirmer", danger = false, typeToConfirm = null, withReason = false, reasonLabel = "Motif" }) {
    return new Promise((resolve) => {
      let done = false;
      const m = openModal(html`
      <h2>${title}</h2>
      <p class="muted">${message}</p>
      <form class="stack" novalidate>
        ${withReason ? html`<div class="field"><label for="cfReason">${reasonLabel}</label><textarea id="cfReason" maxlength="300" required></textarea></div>` : ""}
        ${typeToConfirm ? html`<div class="field"><label for="cfType">Saisissez <strong>${typeToConfirm}</strong> pour confirmer</label><input id="cfType" autocomplete="off"></div>` : ""}
        <div class="modal-actions">
          <button type="button" class="btn" data-close>Annuler</button>
          <button type="submit" class="btn ${danger ? "danger" : "primary"}">${confirmLabel}</button>
        </div>
      </form>`, { label: title, onClose: () => {
        if (!done) resolve(null);
      } });
      m.el.querySelector("form").addEventListener("submit", (e) => {
        e.preventDefault();
        const reason = withReason ? m.el.querySelector("#cfReason").value.trim() : "";
        const typed = typeToConfirm ? m.el.querySelector("#cfType").value.trim() : "";
        if (withReason && !reason) {
          m.el.querySelector("#cfReason").focus();
          return;
        }
        if (typeToConfirm && typed.toLowerCase() !== typeToConfirm.toLowerCase()) {
          m.el.querySelector("#cfType").focus();
          return;
        }
        done = true;
        m.close();
        resolve({ reason, typed });
      });
    });
  }
  function formData(form) {
    const out = {};
    form.querySelectorAll("[name]").forEach((el) => {
      if (el.type === "checkbox") out[el.name] = el.checked;
      else if (el.type === "radio") {
        if (el.checked) out[el.name] = el.value;
      } else out[el.name] = el.value;
    });
    return out;
  }
  function clearErrors(form) {
    form.querySelectorAll(".field.invalid").forEach((f) => f.classList.remove("invalid"));
    form.querySelectorAll(".field .error, .form-error").forEach((e) => e.remove());
  }
  function showErrors(form, err) {
    clearErrors(form);
    const fields = err && err.fields;
    let placed = false;
    if (fields) {
      for (const [name, msg] of Object.entries(fields)) {
        const input = form.querySelector(`[name="${name}"]`);
        const field = input && input.closest(".field");
        if (field) {
          field.classList.add("invalid");
          field.insertAdjacentHTML("beforeend", String(html`<span class="error">${msg}</span>`));
          placed = true;
        }
      }
    }
    if (!placed || !fields) {
      form.insertAdjacentHTML("afterbegin", String(html`<div class="form-error" role="alert">${err.message}</div>`));
    }
    const firstBad = form.querySelector(".field.invalid input, .field.invalid select, .field.invalid textarea");
    if (firstBad) firstBad.focus();
  }
  async function busy(btn, fn) {
    if (!btn) return fn();
    btn.classList.add("loading");
    btn.setAttribute("aria-busy", "true");
    try {
      return await fn();
    } finally {
      btn.classList.remove("loading");
      btn.removeAttribute("aria-busy");
    }
  }
  function setTitle(t) {
    document.title = t ? `${t} – Azriel Paradise` : "Azriel Paradise – Fournisseurs";
  }
  var backButton = (fallback = "#/") => html`<button class="icon-btn back-btn" type="button" data-back="${fallback}" aria-label="Retour">${ic("back")}</button>`;
  function pageHead(title, fallback) {
    return html`<div class="page-head">${fallback !== null ? backButton(fallback) : ""}<h1>${title}</h1></div>`;
  }
  function emptyState({ iconName = "info", title, text, action = "" }) {
    return html`<div class="empty-state"><div class="big-icon">${ic(iconName)}</div><h2>${title}</h2><p>${text}</p>${action}</div>`;
  }
  function passwordField({ name, label, autocomplete = "current-password", id = name, minlength }) {
    return html`<div class="field"><label for="${id}">${label}</label>
    <div class="password-wrap"><input id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" required ${minlength ? raw(`minlength="${minlength}"`) : ""}>
    <button class="icon-btn" type="button" data-toggle-pw aria-label="Afficher le mot de passe" aria-pressed="false">${ic("eye")}</button></div></div>`;
  }
  if (typeof document !== "undefined") {
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-toggle-pw]");
      if (!b) return;
      const input = b.parentElement.querySelector("input");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      b.setAttribute("aria-pressed", String(show));
      b.setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe");
      b.innerHTML = icon(show ? "eyeOff" : "eye");
    });
  }

  // ../frontend/js/views/community.js
  var verifiedBadge = (on) => on ? html`<span class="badge verified" title="Vendeur certifié par Azriel Paradise">${ic("check")} Certifié</span>` : "";
  function shopLogo(s, cls = "") {
    if (s.team) return html`<span class="avatar team ${cls}">AP</span>`;
    const src = safeImg2(s.logoUrl || s.image);
    return html`<span class="avatar ${cls}">${src ? html`<img src="${src}" alt="" loading="lazy" decoding="async" width="92" height="92">` : initials({ username: s.shopName || s.name || "?" })}</span>`;
  }
  function sellerRow(s) {
    return html`<a class="list-row" href="#/boutique/${s.id}">${shopLogo(s, "sm")}
    <span class="grow"><span class="title">${s.shopName} ${verifiedBadge(s.verified)}</span>
      <span class="sub sub-line">${s.productCount} produit(s)${s.description ? " · " + s.description.slice(0, 80) : ""}</span></span>
    <span class="chev">${ic("chev")}</span></a>`;
  }
  async function sellersPage(view2, params, query) {
    setTitle("Vendeurs");
    const q = query.get("q") || "";
    view2.innerHTML = String(html`${pageHead("Vendeurs", "#/")}
    <form class="toolbar" role="search" id="sellerSearch">
      <label class="sr-only" for="sq">Rechercher un vendeur</label>
      <input class="input" id="sq" name="q" type="search" value="${q}" placeholder="Nom de boutique, vendeur…" autocomplete="off" enterkeyhint="search">
      <button class="btn primary" type="submit">${ic("search")} Rechercher</button>
    </form>
    <div id="sellerBox"><div class="skeleton"></div></div>`);
    const input = view2.querySelector("#sq");
    view2.querySelector("#sellerSearch").addEventListener("submit", (e) => {
      e.preventDefault();
      go(`#/vendeurs?q=${encodeURIComponent(input.value.trim())}`);
    });
    const box = view2.querySelector("#sellerBox");
    try {
      const { sellers } = await get(`/api/sellers${q ? "?q=" + encodeURIComponent(q) : ""}`);
      box.innerHTML = sellers.length ? String(html`<div class="list">${sellers.map(sellerRow)}</div>`) : String(emptyState({ iconName: "store", title: q ? "Aucun vendeur trouvé" : "Aucun vendeur pour le moment", text: q ? "Essayez un autre nom." : "Les boutiques validées par Azriel Paradise apparaîtront ici." }));
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Indisponible", text: e.message }));
    }
  }
  async function shopPage(view2, { id }) {
    view2.innerHTML = String(html`${pageHead("Boutique", "#/vendeurs")}<div class="skeleton"></div>`);
    let r;
    try {
      r = await get(`/api/sellers/${encodeURIComponent(id)}`);
    } catch (e) {
      view2.innerHTML = String(html`${pageHead("Boutique", "#/vendeurs")}${emptyState({ iconName: "store", title: "Boutique introuvable", text: e.message, action: html`<a class="btn" href="#/vendeurs">Voir les vendeurs</a>` })}`);
      return;
    }
    const s = r.seller;
    setTitle(s.shopName);
    const own = state.user && state.user.id === s.id;
    view2.innerHTML = String(html`${pageHead(s.shopName, "#/vendeurs")}
    <div class="stack">
      <div class="card profile-head">${shopLogo(s, "lg")}
        <div class="min-0"><div class="title name-lg">${s.shopName} ${verifiedBadge(s.verified)}</div>
          <div class="muted small">@${s.username} · vendeur depuis ${fmtDate(s.since, { time: false })}</div>
          ${s.description ? html`<p class="product-desc">${s.description}</p>` : ""}
          <div class="row mt-6">
            ${own ? html`<a class="btn" href="#/seller">${ic("store")} Gérer ma boutique</a><a class="btn primary" href="#/seller/product/new">${ic("plus")} Ajouter un produit</a>` : html`<button class="btn primary" type="button" id="contactBtn">${ic("chat")} Envoyer un message</button>`}
          </div></div></div>
      <h2 class="section-title">Produits (${r.products.length})</h2>
      ${r.products.length ? html`<div class="grid">${r.products.map(productCard)}</div>` : emptyState({ iconName: "bag", title: "Aucun produit publié", text: "Ce vendeur n’a pas encore de produit en ligne." })}
    </div>`);
    view2.querySelector("#contactBtn")?.addEventListener("click", () => contactSeller(s));
  }
  function contactSeller(s, product2 = null) {
    if (!state.user) {
      toast("Connectez-vous pour écrire au vendeur.", "error");
      go("#/login?next=" + encodeURIComponent(location.hash));
      return;
    }
    const m = openModal(html`<h2>Message à ${s.shopName}</h2>
    ${product2 ? html`<p class="muted small">À propos de : ${product2.title}</p>` : ""}
    <form class="stack" novalidate>
      <div class="field"><label for="msgBody">Votre message</label><textarea id="msgBody" maxlength="2000" required placeholder="Bonjour, ce produit est-il disponible ?"></textarea></div>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button type="submit" class="btn primary">${ic("chat")} Envoyer</button></div>
    </form>`, { label: `Message à ${s.shopName}` });
    const form = m.el.querySelector("form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const body = m.el.querySelector("#msgBody").value.trim();
      if (!body) {
        m.el.querySelector("#msgBody").focus();
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const r = await post("/api/messages", { sellerId: s.id, body, ...product2 ? { productId: product2.id } : {} });
          m.close();
          toast("Message envoyé");
          go(`#/messages/${r.conversationId}`);
        } catch (err) {
          toastError(err);
        }
      });
    });
  }
  async function inbox(view2) {
    setTitle("Messages");
    if (!state.user) {
      go("#/login?next=%23%2Fmessages");
      return;
    }
    view2.innerHTML = String(html`${pageHead("Messages", "#/account")}<div id="convBox"><div class="skeleton"></div></div>`);
    const box = view2.querySelector("#convBox");
    try {
      const { conversations } = await get("/api/messages");
      box.innerHTML = conversations.length ? String(html`<div class="list">${conversations.map((c) => html`<a class="list-row" href="#/messages/${c.id}">
        ${shopLogo({ name: c.other.name, image: c.other.image, team: c.other.team }, "sm")}
        <span class="grow"><span class="title">${c.other.name} ${verifiedBadge(c.other.verified)}${c.unread ? html` <span class="status open">${c.unread} nouveau(x)</span>` : ""}</span>
          <span class="sub sub-line">${c.role === "seller" ? "Client · " : ""}${(c.lastMessage || "").replace(/^\[Produit : [^\]]*\]\n/, "").slice(0, 90)}</span>
          <span class="sub sub-line">${fmtDate(c.lastMessageAt)}</span></span>
        <span class="chev">${ic("chev")}</span></a>`)}</div>`) : String(emptyState({ iconName: "chat", title: "Aucune conversation", text: "Trouvez un vendeur et écrivez-lui depuis sa boutique ou une fiche produit.", action: html`<a class="btn primary" href="#/vendeurs">Voir les vendeurs</a>` }));
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Indisponible", text: e.message }));
    }
  }
  async function thread(view2, { id }) {
    setTitle("Conversation");
    if (!state.user) {
      go("#/login?next=" + encodeURIComponent(location.hash));
      return;
    }
    let r;
    try {
      r = await get(`/api/messages/${encodeURIComponent(id)}`);
    } catch (e) {
      view2.innerHTML = String(html`${pageHead("Conversation", "#/messages")}${emptyState({ iconName: "chat", title: "Conversation introuvable", text: e.message })}`);
      return;
    }
    const o = r.conversation.other;
    view2.innerHTML = String(html`${pageHead(o.name, "#/messages")}
    <div class="narrow stack">
      ${o.team ? html`<p class="muted small">${ic("shield")} Conversation privée avec l’équipe Azriel Paradise. Nous vous répondons ici, sur la plateforme.</p>` : o.isShop ? html`<a class="btn sm" href="#/boutique/${o.id}">${ic("store")} Voir la boutique ${verifiedBadge(o.verified)}</a>` : html`<p class="muted small">Client de votre boutique</p>`}
      <p class="small muted">Pour votre sécurité, restez sur Azriel Paradise : ne payez jamais en dehors de la plateforme. L’équipe peut consulter les conversations en cas de signalement.</p>
      <div class="chat" id="chat" aria-live="polite">${r.messages.map((m) => bubble(m))}</div>
      <form class="chat-form" id="chatForm" novalidate>
        <label class="sr-only" for="reply">Votre message</label>
        <textarea id="reply" class="input" maxlength="2000" rows="2" placeholder="Écrire un message…" required></textarea>
        <button class="btn primary" type="submit" aria-label="Envoyer">${ic("chat")} Envoyer</button>
      </form>
    </div>`);
    const chat = view2.querySelector("#chat");
    chat.lastElementChild?.scrollIntoView({ block: "end" });
    const form = view2.querySelector("#chatForm");
    const input = form.querySelector("#reply");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const body = input.value.trim();
      if (!body) {
        input.focus();
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const { message } = await post(`/api/messages/${encodeURIComponent(id)}`, { body });
          chat.insertAdjacentHTML("beforeend", String(bubble({ mine: true, body: message.body, createdAt: message.created_at })));
          input.value = "";
          chat.lastElementChild.scrollIntoView({ block: "end", behavior: "smooth" });
        } catch (err) {
          toastError(err);
        }
      });
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    refreshNotifications();
  }
  async function contactTeam(view2) {
    setTitle("Contacter l’équipe");
    if (!state.user) {
      go("#/login?next=%23%2Fcontact");
      return;
    }
    if (state.user.role === "admin") {
      go("#/admin?tab=messages");
      return;
    }
    view2.innerHTML = String(html`${pageHead("Écrire à l’équipe", "#/account")}
    <form class="card narrow stack" id="teamForm" novalidate>
      <p class="muted">Un problème avec une commande, un vendeur, un paiement ? Une question sur la certification ? Écrivez-nous : un administrateur vous répond ici, dans vos messages.</p>
      <div class="field"><label for="teamBody">Votre message</label><textarea id="teamBody" maxlength="2000" required></textarea></div>
      <button class="btn primary" type="submit">${ic("chat")} Envoyer à l’équipe</button>
    </form>`);
    const form = view2.querySelector("#teamForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const body = form.querySelector("#teamBody").value.trim();
      if (!body) {
        form.querySelector("#teamBody").focus();
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const r = await post("/api/messages/support", { body });
          toast("Message envoyé à l’équipe");
          go(`#/messages/${r.conversationId}`);
        } catch (err) {
          toastError(err);
        }
      });
    });
  }
  function bubble(m, showAuthor = false) {
    const product2 = /^\[Produit : ([^\]]*)\]\n/.exec(m.body);
    const text = product2 ? m.body.slice(product2[0].length) : m.body;
    return html`<div class="bubble ${m.mine ? "mine" : ""} ${m.team ? "team" : ""}">
    ${(showAuthor || m.team) && m.author ? html`<span class="bubble-author">${m.author}</span>` : ""}
    ${product2 ? html`<span class="bubble-ref">${ic("bag")} ${product2[1]}</span>` : ""}
    <span class="bubble-text">${text}</span><span class="bubble-time">${fmtDate(m.createdAt)}</span></div>`;
  }

  // ../frontend/js/views/shop.js
  var sessionId = (() => {
    try {
      let s = localStorage.getItem("ap_sid");
      if (!s) {
        s = "sid_" + crypto.getRandomValues(new Uint32Array(4)).join("");
        localStorage.setItem("ap_sid", s);
      }
      return s;
    } catch {
      return null;
    }
  })();
  function productCard(p, { eager = false } = {}) {
    const img = safeImg2(p.image_url || p.images && p.images[0] && p.images[0].url);
    const fav = state.favoriteIds.has(p.id);
    const out = !(p.stock > 0);
    return html`<article class="product-card">
    <a class="open" href="#/product/${p.id}" aria-label="${p.title}, ${fcfa(p.price)}">
      <div class="thumb">${img ? raw(productImage(img, { alt: p.title, eager, loading: eager ? "eager" : "lazy", sizes: "(max-width: 700px) calc(50vw - 24px), (max-width: 1100px) calc((100vw - 72px) / 3), 260px", width: 800, height: 800 })) : ic(categoryIcon(p))}</div>
      <div class="body">
        <h3>${p.title}</h3>
        <div class="price-row"><span class="price">${fcfa(p.price)}</span>${p.old_price ? html`<span class="old-price">${fcfa(p.old_price)}</span>` : ""}</div>
        <span class="small muted card-seller">${p.seller ? html`${p.seller.shopName} ${verifiedBadge(p.seller.verified)}` : "Azriel Paradise"}</span>
      </div>
    </a>
    <div class="badges">${out ? html`<span class="badge out">Rupture</span>` : html`<span class="badge stock">En stock</span>`}${p.old_price || p.is_promo ? html`<span class="badge promo">Promo</span>` : ""}</div>
    <button class="fav-btn" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? "Retirer des favoris" : "Ajouter aux favoris"} : ${p.title}">${ic("heart")}</button>
  </article>`;
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-fav]");
    if (!b) return;
    e.preventDefault();
    const id = Number(b.dataset.fav);
    try {
      const now = await toggleFavorite(id);
      document.querySelectorAll(`[data-fav="${id}"]`).forEach((x) => {
        x.setAttribute("aria-pressed", String(now));
        x.setAttribute("aria-label", now ? "Retirer des favoris" : "Ajouter aux favoris");
      });
      toast(now ? "Ajouté à vos favoris" : "Retiré de vos favoris");
      const nav = document.querySelector('[data-nav="favorites"] .icon');
      if (nav) {
        nav.classList.remove("bump");
        void nav.offsetWidth;
        nav.classList.add("bump");
      }
      if (!now && location.hash.startsWith("#/favorites")) b.closest(".product-card, .line-item")?.remove();
    } catch (err) {
      if (err.needLogin) {
        toast(err.message, "error");
        go("#/login?next=" + encodeURIComponent(location.hash));
      } else toastError(err);
    }
  });
  async function home(view2, params, query) {
    setTitle("Accueil");
    const cat = query.get("cat") || "all";
    const sort = query.get("sort") || "default";
    view2.innerHTML = String(html`
    <section class="hero">
      <h1>Azriel Paradise, <span class="hero-mark">votre passerelle</span> vers les meilleurs fournisseurs</h1>
      <p class="muted">Qualité premium • petites quantités • pour lancer ou développer votre business.</p>
    </section>
    <div class="filters" id="homeCats" aria-label="Catégories">
      <a class="chip ${cat === "all" ? "active" : ""}" href="#/">Tous</a>
      <a class="chip ${cat === "promo" ? "active" : ""}" href="#/?cat=promo">Promotions</a>
    </div>
    <div class="section-head">
      <h2 class="section-title">Nos produits</h2>
      <select class="input sort" id="sortSel" aria-label="Trier les produits">
        <option value="default">Trier par</option>
        <option value="price-asc" ${sort === "price-asc" ? raw("selected") : ""}>Prix croissant</option>
        <option value="price-desc" ${sort === "price-desc" ? raw("selected") : ""}>Prix décroissant</option>
        <option value="new" ${sort === "new" ? raw("selected") : ""}>Nouveautés</option>
      </select>
    </div>
    <div id="productsGrid" class="grid">${Array.from({ length: 6 }, () => raw('<div class="skeleton"></div>'))}</div>`);
    view2.querySelector("#sortSel").addEventListener("change", (e) => {
      const u = new URL(location.href);
      if (e.target.value === "default") u.hash = cat === "all" ? "#/" : `#/?cat=${cat}`;
      else u.hash = `#/?cat=${cat}&sort=${e.target.value}`;
      location.hash = u.hash;
    });
    const grid = view2.querySelector("#productsGrid");
    const catsBox = view2.querySelector("#homeCats");
    const catsPromise = loadCategories().then((cats) => {
      if (!catsBox || !cats.length) return;
      catsBox.innerHTML = String(html`
      <a class="chip ${cat === "all" ? "active" : ""}" href="#/">Tous</a>
      ${cats.map((c) => html`<a class="chip ${cat === c.slug ? "active" : ""}" href="#/?cat=${c.slug}">${c.name}</a>`)}
      <a class="chip ${cat === "promo" ? "active" : ""}" href="#/?cat=promo">Promotions</a>`);
    }).catch(() => {
    });
    const productsPromise = (async () => {
      try {
        const qs = cat === "promo" ? "?promo=true" : cat !== "all" ? `?category=${encodeURIComponent(cat)}` : "";
        let { products } = await get(`/api/products${qs}`);
        if (sort === "price-asc") products = [...products].sort((a, b) => a.price - b.price);
        if (sort === "price-desc") products = [...products].sort((a, b) => b.price - a.price);
        if (sort === "new") products = [...products].sort((a, b) => b.id - a.id);
        grid.innerHTML = products.length ? String(html`${products.map(productCard)}`) : String(emptyState({ iconName: "bag", title: "Aucun produit ici", text: "Revenez bientôt ou explorez une autre catégorie.", action: html`<a class="btn primary" href="#/">Voir tout le catalogue</a>` }));
      } catch (e) {
        grid.innerHTML = String(emptyState({ iconName: "info", title: "Catalogue indisponible", text: e.message }));
      }
    })();
    await Promise.all([catsPromise, productsPromise]);
  }
  function footer() {
    return html`<footer class="site-footer">
    <nav aria-label="Liens utiles"><a href="#/about">À propos</a><a href="#/help">Aide</a><a href="#/legal/terms">Conditions</a><a href="#/legal/privacy">Confidentialité</a><a href="#/legal/credits">Crédits photos</a></nav>
    Azriel Paradise © 2026 – Créé par Diakité Ismaël
  </footer>`;
  }
  async function product(view2, { id }) {
    let data;
    try {
      data = await get(`/api/products/item/${encodeURIComponent(id)}`);
    } catch (e) {
      view2.innerHTML = String(html`${pageHead("Produit", "#/")}${emptyState({ iconName: "bag", title: "Produit introuvable", text: e.message, action: html`<a class="btn primary" href="#/">Retour au catalogue</a>` })}`);
      return;
    }
    const p = data.product;
    setTitle(p.title);
    post("/api/memory/viewed", { productTitle: p.title, sessionId }).catch(() => {
    });
    const imgs = (p.images || []).map((i) => safeImg2(i.url)).filter(Boolean);
    const maxQty = Math.max(1, Math.min(10, p.stock));
    const fav = state.favoriteIds.has(p.id);
    view2.innerHTML = String(html`
    ${pageHead(p.title, "#/")}
    <div class="product-page">
      <div>
        <div class="gallery" id="gallery" tabindex="0" aria-label="Photos du produit">
          ${imgs.length ? imgs.map((src, i) => html`<img src="${src}" alt="${p.title} – photo ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}" decoding="async" width="800" height="800">`) : html`<div class="thumb thumb-full">${ic(categoryIcon(p))}</div>`}
        </div>
        ${imgs.length > 1 ? html`<div class="gallery-dots" aria-hidden="true">${imgs.map((_, i) => html`<span class="${i === 0 ? "on" : ""}"></span>`)}</div>` : ""}
      </div>
      <div class="stack">
        <div class="row"><span class="price price-lg">${fcfa(p.price)}</span>${p.old_price ? html`<span class="old-price">${fcfa(p.old_price)}</span>` : ""}
          <span class="spacer"></span>${p.stock > 0 ? html`<span class="badge stock">En stock (${p.stock})</span>` : html`<span class="badge out">Rupture de stock</span>`}</div>
        ${p.seller ? html`<div class="row"><span class="small muted">Vendu par</span> <a class="seller-link" href="#/boutique/${p.seller.id}">${ic("store")} ${p.seller.shopName}</a>${verifiedBadge(p.seller.verified)}${!state.user || state.user.id !== p.seller.id ? html`<button class="btn sm" type="button" id="contactSeller">${ic("chat")} Écrire au vendeur</button>` : ""}</div>` : html`<p class="small muted">Vendu par Azriel Paradise</p>`}
        <p class="product-desc">${p.description || "Produit premium sourcé en Chine – qualité garantie."}</p>
        <div class="row">
          <span class="label">Quantité</span>
          <div class="qty" role="group" aria-label="Quantité">
            <button type="button" data-q="-1" aria-label="Diminuer la quantité">−</button>
            <output id="qty" aria-live="polite">1</output>
            <button type="button" data-q="1" aria-label="Augmenter la quantité">+</button>
          </div>
        </div>
        <div class="row">
          <button class="btn primary grow-1" id="addCart" type="button" ${p.stock > 0 ? "" : raw("disabled")}>${ic("cart")} Ajouter au panier</button>
          <button class="icon-btn bordered icon-btn-lg" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? "Retirer des favoris" : "Ajouter aux favoris"}">${ic("heart")}</button>
        </div>
      </div>
    </div>
    ${data.related.length ? html`<h2 class="section-title">Produits recommandés</h2><div class="grid">${data.related.map(productCard)}</div>` : ""}`);
    let qty = 1;
    const out = view2.querySelector("#qty");
    view2.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => {
      qty = Math.max(1, Math.min(maxQty, qty + Number(b.dataset.q)));
      out.textContent = qty;
    }));
    view2.querySelector("#contactSeller")?.addEventListener("click", () => contactSeller({ id: p.seller.id, shopName: p.seller.shopName }, p));
    const addBtn = view2.querySelector("#addCart");
    addBtn.addEventListener("click", () => busy(addBtn, async () => {
      try {
        await addToCart(p.id, qty);
        toast("Produit ajouté au panier");
        const nav = document.querySelector('[data-nav="cart"] .icon');
        if (nav) {
          nav.classList.remove("bump");
          void nav.offsetWidth;
          nav.classList.add("bump");
        }
      } catch (e) {
        toastError(e);
      }
    }));
    const gal = view2.querySelector("#gallery");
    const dots = view2.querySelectorAll(".gallery-dots span");
    if (gal && dots.length) {
      gal.addEventListener("scroll", () => {
        const i = Math.round(gal.scrollLeft / gal.clientWidth);
        dots.forEach((d, j) => d.classList.toggle("on", i === j));
      }, { passive: true });
    }
  }
  async function search(view2, params, query) {
    setTitle("Recherche");
    const q = query.get("q") || "";
    view2.innerHTML = String(html`
    ${pageHead("Recherche", "#/")}
    <form class="toolbar" role="search" id="searchForm">
      <label class="sr-only" for="q">Rechercher un produit</label>
      <input class="input" id="q" name="q" type="search" value="${q}" placeholder="Produit ou vendeur : iPhone, montre…" autocomplete="off" enterkeyhint="search">
      <button class="btn primary" type="submit">${ic("search")} Rechercher</button>
    </form>
    <div id="results"></div>`);
    const form = view2.querySelector("#searchForm");
    const input = form.querySelector("#q");
    if (!q) input.focus();
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      go(`#/search?q=${encodeURIComponent(input.value.trim())}`);
    });
    const box = view2.querySelector("#results");
    if (!q) {
      box.innerHTML = String(emptyState({ iconName: "search", title: "Que cherchez-vous ?", text: "La recherche comprend les fautes de frappe et les synonymes (ex. « ifone », « basket »)." }));
      return;
    }
    try {
      const [r, sr] = await Promise.all([get(`/api/search?q=${encodeURIComponent(q)}${sessionId ? "&sessionId=" + sessionId : ""}`), get(`/api/sellers?q=${encodeURIComponent(q)}`).catch(() => ({ sellers: [] }))]);
      box.innerHTML = String(html`
      ${sr.sellers.length ? html`<h2 class="section-title">Vendeurs (${sr.sellers.length})</h2><div class="list">${sr.sellers.slice(0, 5).map(sellerRow)}</div>${sr.sellers.length > 5 ? html`<a class="link-btn" href="#/vendeurs?q=${encodeURIComponent(q)}">Voir tous les vendeurs</a>` : ""}<h2 class="section-title">Produits</h2>` : ""}
      ${r.correctedFrom ? html`<p class="muted">Résultats pour « ${r.effectiveQuery} » (au lieu de « ${q} »)</p>` : ""}
      <p class="muted small">${r.count} résultat(s)</p>
      ${r.results.length ? html`<div class="grid">${r.results.map(productCard)}</div>` : emptyState({ iconName: "search", title: "Aucun résultat", text: "Essayez un autre mot ou parcourez les catégories.", action: html`<a class="btn" href="#/">Voir le catalogue</a>` })}`);
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Recherche indisponible", text: e.message }));
    }
  }
  async function favorites(view2) {
    setTitle("Favoris");
    if (!state.user) {
      view2.innerHTML = String(html`${pageHead("Mes favoris", "#/")}${emptyState({
        iconName: "heart",
        title: "Retrouvez vos coups de cœur",
        text: "Connectez-vous pour enregistrer des favoris et les retrouver sur tous vos appareils.",
        action: html`<a class="btn primary" href="#/login?next=%23%2Ffavorites">Se connecter</a><a class="link-btn" href="#/register">Créer un compte</a>`
      })}`);
      return;
    }
    view2.innerHTML = String(html`${pageHead("Mes favoris", "#/")}<div id="favBox"><div class="grid">${Array.from({ length: 4 }, () => raw('<div class="skeleton"></div>'))}</div></div>`);
    const box = view2.querySelector("#favBox");
    try {
      const { products } = await get("/api/favorites");
      state.favoriteIds = new Set(products.map((p) => p.id));
      emit();
      if (!products.length) {
        box.innerHTML = String(emptyState({
          iconName: "heart",
          title: "Aucun favori pour l’instant",
          text: "Touchez le cœur sur un produit pour l’ajouter ici. Vos favoris sont synchronisés avec votre compte et vous êtes prévenu en cas de baisse de prix ou de retour en stock.",
          action: html`<a class="btn primary" href="#/">Découvrir les produits</a>`
        }));
        return;
      }
      box.innerHTML = String(html`<p class="muted small">${products.length} produit(s) enregistré(s) · synchronisés sur tous vos appareils</p>
      <div class="list">${products.map((p) => html`<div class="line-item">
        <a href="#/product/${p.id}">${safeImg2(p.image_url) ? html`<img src="${safeImg2(p.image_url)}" alt="">` : html`<span class="ph"></span>`}</a>
        <div class="grow"><a class="title plain-link" href="#/product/${p.id}">${p.title}</a>
          <div><span class="price">${fcfa(p.price)}</span> ${p.available ? p.stock > 0 ? "" : html`<span class="status cancelled">Rupture</span>` : html`<span class="status cancelled">Indisponible</span>`}</div></div>
        ${p.available && p.stock > 0 ? html`<button class="btn sm primary" type="button" data-add="${p.id}">${ic("cart")}<span class="sr-only">Ajouter au panier</span></button>` : ""}
        <button class="remove-x" type="button" data-fav="${p.id}" aria-pressed="true" aria-label="Retirer ${p.title} des favoris">${ic("x")}</button>
      </div>`)}</div>`);
      box.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => busy(b, async () => {
        try {
          await addToCart(Number(b.dataset.add), 1);
          toast("Produit ajouté au panier");
        } catch (e) {
          toastError(e);
        }
      })));
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Favoris indisponibles", text: e.message }));
    }
  }
  async function cart(view2) {
    setTitle("Panier");
    view2.innerHTML = String(html`${pageHead("Mon panier", "#/")}<div id="cartBox"><div class="skeleton"></div></div>`);
    const box = view2.querySelector("#cartBox");
    async function load() {
      let items;
      if (state.user) {
        items = (await get("/api/cart")).items;
      } else {
        const local = guestCart();
        items = (await Promise.all(local.map(async (i) => {
          try {
            const { product: p } = await get(`/api/products/item/${i.productId}`);
            return { productId: p.id, title: p.title, price: p.price, imageUrl: p.image_url, quantity: i.quantity, stock: p.stock, available: p.stock >= i.quantity, lineTotal: p.price * i.quantity };
          } catch {
            setGuestQuantity(i.productId, 0);
            return null;
          }
        }))).filter(Boolean);
      }
      renderCart(items);
    }
    function renderCart(items) {
      if (!items.length) {
        box.innerHTML = String(emptyState({ iconName: "cart", title: "Votre panier est vide", text: "Ajoutez des produits depuis le catalogue.", action: html`<a class="btn primary" href="#/">Voir les produits</a>` }));
        return;
      }
      const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
      box.innerHTML = String(html`<div class="split">
      <div class="list">${items.map((i) => html`<div class="line-item">
        ${safeImg2(i.imageUrl) ? html`<img src="${safeImg2(i.imageUrl)}" alt="">` : html`<span class="ph"></span>`}
        <div class="grow">
          <a class="title plain-link" href="#/product/${i.productId}">${i.title}</a>
          <div class="price">${fcfa(i.price)}</div>
          ${!i.available ? html`<div class="small text-danger">Stock disponible : ${i.stock}</div>` : ""}
          <div class="qty mt-6" role="group" aria-label="Quantité de ${i.title}">
            <button type="button" data-set="${i.productId}" data-v="${i.quantity - 1}" aria-label="Diminuer" ${i.quantity <= 1 ? raw("disabled") : ""}>−</button>
            <output>${i.quantity}</output>
            <button type="button" data-set="${i.productId}" data-v="${i.quantity + 1}" aria-label="Augmenter" ${i.quantity >= Math.min(99, i.stock) ? raw("disabled") : ""}>+</button>
          </div>
        </div>
        <button class="remove-x" type="button" data-remove="${i.productId}" aria-label="Retirer ${i.title} du panier">${ic("x")}</button>
      </div>`)}</div>
      <div class="card sticky">
        <div class="summary-row"><span>Sous-total</span><strong>${fcfa(subtotal)}</strong></div>
        <p class="small muted">Les frais de livraison sont calculés à l’étape suivante selon le mode choisi.</p>
        ${state.user ? html`<a class="btn primary block" href="#/checkout">Passer à la caisse</a>` : html`<a class="btn primary block" href="#/login?next=%23%2Fcheckout">Se connecter pour commander</a><p class="small muted center">Votre panier sera conservé.</p>`}
      </div></div>`);
      box.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => change(Number(b.dataset.remove), 0, b)));
      box.querySelectorAll("[data-set]").forEach((b) => b.addEventListener("click", () => change(Number(b.dataset.set), Number(b.dataset.v), b)));
    }
    async function change(productId, quantity, btn) {
      await busy(btn, async () => {
        try {
          if (!state.user) setGuestQuantity(productId, quantity);
          else if (quantity <= 0) await del(`/api/cart/items/${productId}`);
          else await put(`/api/cart/items/${productId}`, { quantity });
          if (quantity <= 0) toast("Produit retiré du panier");
          await refreshCartCount();
          await load();
        } catch (e) {
          toastError(e);
        }
      });
    }
    try {
      await load();
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Panier indisponible", text: e.message }));
    }
  }
  async function checkout(view2) {
    setTitle("Commande");
    if (!state.user) {
      go("#/login?next=%23%2Fcheckout");
      return;
    }
    const [{ modes }, cartData, addrData] = await Promise.all([
      get("/api/orders/shipping-modes"),
      get("/api/cart"),
      get("/api/account/addresses").catch(() => ({ addresses: [] }))
    ]);
    if (!cartData.items.length) {
      go("#/cart");
      return;
    }
    const u = state.user;
    const def = addrData.addresses.find((a) => a.is_default);
    const idem = "co_" + crypto.getRandomValues(new Uint32Array(3)).join("_");
    const preferred = u.preferredDelivery || "";
    view2.innerHTML = String(html`
    ${pageHead("Finaliser la commande", "#/cart")}
    <div class="split">
      <form class="card" id="coForm" novalidate>
        ${addrData.addresses.length ? html`<div class="field"><label for="addrPick">Adresse enregistrée</label>
          <select id="addrPick"><option value="">— Saisir une autre adresse —</option>${addrData.addresses.map((a) => html`<option value="${a.id}" ${a.is_default ? raw("selected") : ""}>${a.label} – ${a.line}, ${a.city}</option>`)}</select></div>` : ""}
        <div class="field"><label for="customerName">Nom complet</label><input id="customerName" name="customerName" autocomplete="name" required value="${def ? def.recipient : u.name || ""}"></div>
        <div class="field"><label for="customerPhone">Numéro de téléphone (WhatsApp)</label><input id="customerPhone" name="customerPhone" type="tel" inputmode="tel" autocomplete="tel" required value="${def ? def.phone : u.phone || ""}" placeholder="+225 01 02 03 04 05"></div>
        <div class="field"><label for="deliveryAddress">Adresse de livraison</label><input id="deliveryAddress" name="deliveryAddress" autocomplete="street-address" value="${def ? `${def.line}, ${def.city}` : ""}" placeholder="Quartier, rue, ville"></div>
        <div class="field"><label for="deliveryMode">Option de livraison</label>
          <select id="deliveryMode" name="deliveryMode" required>
            <option value="" ${preferred ? "" : raw("selected")} disabled>Choisir un mode de livraison</option>
            ${modes.map((m) => html`<option value="${m.id}" ${preferred === m.id ? raw("selected") : ""}>${m.label}</option>`)}
          </select>
          <span class="hint">Avion Premium : 25 000 F/kg – téléphone 50 000 F – ordinateur 100 000 F · Avion Économique : 20 000 F/kg, objets du quotidien uniquement · Bateau Économique : 220–230 000 F/CBM (min 23 000 F) · Bateau Premium : 240 000 F/CBM (min 30 000 F).</span>
        </div>
        <div class="field"><label for="notes">Remarque (facultatif)</label><textarea id="notes" name="notes" maxlength="500"></textarea></div>
        <button class="btn success block" type="submit" id="confirmBtn">Confirmer la commande</button>
        <p class="small muted center">Le total est recalculé et vérifié par nos serveurs (prix, stock, livraison).</p>
      </form>
      <aside class="card sticky" aria-live="polite" id="quoteBox"></aside>
    </div>`);
    const form = view2.querySelector("#coForm");
    const quoteBox = view2.querySelector("#quoteBox");
    const addrMap = new Map(addrData.addresses.map((a) => [String(a.id), a]));
    const pick = view2.querySelector("#addrPick");
    if (pick) pick.addEventListener("change", () => {
      const a = addrMap.get(pick.value);
      if (!a) return;
      form.customerName.value = a.recipient;
      form.customerPhone.value = a.phone;
      form.deliveryAddress.value = `${a.line}, ${a.city}`;
    });
    async function refreshQuote() {
      const mode = form.deliveryMode.value;
      try {
        const r = await get(`/api/cart${mode ? "?deliveryMode=" + encodeURIComponent(mode) : ""}`);
        const qd = r.quote;
        quoteBox.innerHTML = String(html`<h2 class="section-title mt-0">Récapitulatif</h2>
        ${r.items.map((i) => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.lineTotal)}</span></div>`)}
        <div class="summary-row"><span>Sous-total</span><strong>${fcfa(qd.subtotal)}</strong></div>
        <div class="summary-row"><span>Livraison</span><strong>${qd.shippingFee === null ? "—" : fcfa(qd.shippingFee)}</strong></div>
        ${qd.shippingError ? html`<div class="form-error">${qd.shippingError}</div>` : ""}
        <div class="summary-row total"><span>Total</span><span>${qd.total === null ? "—" : fcfa(qd.total)}</span></div>`);
        form.querySelector("#confirmBtn").disabled = !mode || !!qd.shippingError;
      } catch (e) {
        quoteBox.innerHTML = String(html`<div class="form-error">${e.message}</div>`);
      }
    }
    form.deliveryMode.addEventListener("change", refreshQuote);
    refreshQuote();
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const btn = form.querySelector("#confirmBtn");
      busy(btn, async () => {
        clearErrors(form);
        try {
          const body = formData(form);
          const r = await post("/api/orders", body, { headers: { "Idempotency-Key": idem } });
          await refreshCartCount();
          await refreshNotifications();
          toast(`Commande ${r.order.reference} enregistrée`);
          go(`#/orders/${r.order.id}?new=1`);
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
  }
  async function orders(view2) {
    setTitle("Mes commandes");
    if (!state.user) {
      go("#/login?next=%23%2Forders");
      return;
    }
    view2.innerHTML = String(html`${pageHead("Mes commandes", "#/account")}<div id="oBox"><div class="skeleton"></div></div>`);
    const box = view2.querySelector("#oBox");
    try {
      const { orders: list } = await get("/api/orders");
      box.innerHTML = list.length ? String(html`<div class="list">${list.map((o) => html`<a class="list-row" href="#/orders/${o.id}">
      <span class="lead">${ic("box")}</span>
      <span class="grow"><span class="title">${o.reference}</span><span class="sub sub-line">${fmtDate(o.created_at)} · ${o.item_count} article(s) · ${fcfa(o.total)}</span></span>
      <span class="status ${o.status}">${o.status_label}</span></a>`)}</div>`) : String(emptyState({ iconName: "box", title: "Aucune commande", text: "Vos commandes et leur suivi apparaîtront ici.", action: html`<a class="btn primary" href="#/">Commencer mes achats</a>` }));
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Commandes indisponibles", text: e.message }));
    }
  }
  function receiptImageData(order, deliveryLabel) {
    const number = (value) => new Intl.NumberFormat("fr-FR").format(Number(value || 0)) + " FCFA";
    const entries = [
      { text: "AZRIEL PARADISE", size: 38, bold: true, color: "#34234f", gap: 18 },
      { text: "REÇU DE COMMANDE", size: 25, bold: true, color: "#1f2937", gap: 12 },
      { text: `Commande : ${order.reference}`, size: 20, bold: true, color: "#334155", gap: 8 },
      { text: `Date : ${fmtDate(order.created_at)}`, size: 17, color: "#475569", gap: 8 },
      { text: `Client : ${order.customer_name}`, size: 18, color: "#334155", gap: 7 },
      { text: `Téléphone : ${order.customer_phone}`, size: 18, color: "#334155", gap: 7 },
      { text: `Livraison : ${deliveryLabel}`, size: 18, color: "#334155", gap: 18 },
      { text: "ARTICLES", size: 18, bold: true, color: "#34234f", gap: 8 },
      ...order.items.map((item) => ({ text: `${item.title} × ${item.quantity} — ${number(item.unit_price * item.quantity)}`, size: 17, color: "#334155", gap: 6 })),
      { text: `Sous-total : ${number(order.subtotal)}`, size: 18, color: "#334155", gap: 7 },
      { text: `Livraison : ${number(order.shipping_fee)}`, size: 18, color: "#334155", gap: 8 },
      { text: `TOTAL : ${number(order.total)}`, size: 23, bold: true, color: "#34234f", gap: 0 }
    ];
    const canvas = document.createElement("canvas");
    canvas.width = 1e3;
    let ctx = canvas.getContext("2d");
    const maxWidth = 840;
    const lineHeight = (entry) => Math.ceil(entry.size * 1.55);
    const wrapped = entries.map((entry) => {
      ctx.font = `${entry.bold ? "700 " : ""}${entry.size}px Arial, sans-serif`;
      const words = entry.text.split(/\s+/);
      const lines = [];
      let line = "";
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > maxWidth) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
      return { ...entry, lines };
    });
    const padding = 80;
    canvas.height = padding * 2 + wrapped.reduce((sum, entry) => sum + lineHeight(entry) * entry.lines.length + entry.gap, 0);
    ctx = canvas.getContext("2d");
    ctx.fillStyle = "#f8f7fb";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#6d4aa1";
    ctx.fillRect(0, 0, 14, canvas.height);
    let y = padding;
    for (const entry of wrapped) {
      ctx.font = `${entry.bold ? "700 " : ""}${entry.size}px Arial, sans-serif`;
      ctx.fillStyle = entry.color;
      for (const line of entry.lines) {
        ctx.fillText(line, padding, y);
        y += lineHeight(entry);
      }
      y += entry.gap;
    }
    return canvas.toDataURL("image/png");
  }
  async function orderDetail(view2, { id }, query) {
    let o;
    try {
      o = (await get(`/api/orders/${encodeURIComponent(id)}`)).order;
    } catch (e) {
      view2.innerHTML = String(html`${pageHead("Commande", "#/orders")}${emptyState({ iconName: "box", title: "Commande introuvable", text: e.message })}`);
      return;
    }
    setTitle(`Commande ${o.reference}`);
    const info = await loadInfo();
    const pay = await get("/api/payments/config").catch(() => ({ mode: "manual", manual: {} }));
    const wa = pay.manual && pay.manual.whatsappNumber || info.supportWhatsapp;
    const deliveryLabel = { "avion-premium": "Avion Premium (Express) – 3 à 7 jours", "avion-economique": "Avion Économique – 10 à 30 jours", "bateau-economique": "Bateau Économique – 45 à 60 jours", "bateau-premium": "Bateau Premium – 30 à 45 jours" }[o.delivery_mode] || o.delivery_mode;
    const waText = encodeURIComponent(`Bonjour Azriel Paradise ! Commande ${o.reference}
Nom : ${o.customer_name}
Téléphone : ${o.customer_phone}
Articles : ${o.items.map((i) => `${i.title} ×${i.quantity}`).join(", ")}
Livraison : ${deliveryLabel}
Total : ${o.total} FCFA
Preuve de paiement Wave jointe.`);
    view2.innerHTML = String(html`
    ${pageHead(`Commande ${o.reference}`, "#/orders")}
    ${query.get("paiement") === "ok" ? html`<div class="panel mb-12">Paiement transmis à Wave. Le statut se met à jour dès que Wave confirme le paiement à nos serveurs.</div>` : ""}
    <div class="split">
      <div class="stack">
        <div class="card">
          <div class="row"><span class="status ${o.status}">${o.status_label}</span><span class="spacer"></span><span class="small muted">${fmtDate(o.created_at)}</span></div>
          <h2 class="section-title">Reçu de commande</h2>
          <div class="summary-row"><span>N° de commande</span><strong>${o.reference}</strong></div>
          <div class="summary-row"><span>Nom</span><span>${o.customer_name}</span></div>
          <div class="summary-row"><span>Téléphone</span><span>${o.customer_phone}</span></div>
          ${o.delivery_address ? html`<div class="summary-row"><span>Adresse</span><span>${o.delivery_address}</span></div>` : ""}
          <div class="summary-row"><span>Livraison</span><span>${deliveryLabel}</span></div>
          <h3 class="section-title">Articles</h3>
          ${o.items.map((i) => html`<div class="summary-row"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
          <div class="summary-row"><span>Sous-total</span><span>${fcfa(o.subtotal)}</span></div>
          <div class="summary-row"><span>Frais de livraison</span><span>${fcfa(o.shipping_fee)}</span></div>
          <div class="summary-row total"><span>Total à payer</span><span>${fcfa(o.total)}</span></div>
        </div>
        <div class="card"><h2 class="section-title mt-0">Suivi</h2>
          <ol class="timeline">${o.history.map((h) => html`<li><strong>${{ pending_payment: "En attente de paiement", paid: "Payée", processing: "En préparation", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" }[h.to_status] || h.to_status}</strong><div class="small muted">${fmtDate(h.created_at)}${h.note ? " · " + h.note : ""}</div></li>`)}</ol>
        </div>
      </div>
      <aside class="card sticky" id="payBox">
        ${o.status === "pending_payment" ? html`
          <h2 class="section-title mt-0">Paiement via Wave</h2>
          ${pay.mode === "api" ? html`<p class="muted">Vous allez être redirigé vers Wave pour payer ${fcfa(o.total)} en toute sécurité.</p><button class="btn primary block" id="payBtn" type="button">${ic("wave")} Payer avec Wave</button>` : html`<ol class="small steps">
                <li>Payez <strong>${fcfa(o.total)}</strong> via Wave avec le bouton ci-dessous.</li>
                <li>Faites une capture de ce reçu et de votre preuve de paiement Wave.</li>
                <li>Envoyez-les sur WhatsApp : votre commande sera validée après vérification.</li></ol>
              <button class="btn primary block" id="payBtn" type="button">${ic("wave")} Payer via Wave</button>
              ${wa ? html`<a id="sendProofBtn" class="btn whatsapp block mt-10" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, "")}?text=${esc(waText)}">${ic("chat")} Envoyer la preuve sur WhatsApp</a>` : ""}
              <p class="small muted">La commande passe à « Payée » uniquement après vérification du paiement par notre équipe.</p>`}
          <button class="btn danger block mt-10" id="cancelBtn" type="button">Annuler la commande</button>` : html`<h2 class="section-title mt-0">Paiement</h2><p>${o.payment_status === "paid" ? html`Payée le ${fmtDate(o.paid_at)}.` : "Aucun paiement attendu."}</p>
          ${wa ? html`<a class="btn whatsapp block" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, "")}?text=${encodeURIComponent("Bonjour, question sur ma commande " + o.reference)}">${ic("chat")} Contacter le support</a>` : ""}`}
      </aside>
    </div>`);
    const sendProofBtn = view2.querySelector("#sendProofBtn");
    if (sendProofBtn) sendProofBtn.addEventListener("click", () => {
      try {
        const image = document.createElement("a");
        image.href = receiptImageData(o, deliveryLabel);
        image.download = `Azriel-Paradise-${String(o.reference).replace(/[^a-z0-9_-]/gi, "-")}.png`;
        image.hidden = true;
        document.body.appendChild(image);
        image.click();
        image.remove();
        toast("Reçu téléchargé. Dans WhatsApp, joins aussi la capture Wave avant l’envoi.");
      } catch {
        toast("Le reçu n’a pas pu être préparé. Tu peux joindre la capture Wave dans WhatsApp.", "error");
      }
    });
    const payBtn = view2.querySelector("#payBtn");
    if (payBtn) payBtn.addEventListener("click", () => busy(payBtn, async () => {
      try {
        const r = await post("/api/payments/wave/checkout", { orderId: o.id });
        if (r.mode === "api" && r.launchUrl) {
          location.href = r.launchUrl;
          return;
        }
        if (r.payUrl) window.open(r.payUrl, "_blank", "noopener");
        else toast("Le lien de paiement Wave n’est pas encore configuré. Contactez le support sur WhatsApp.", "error", 7e3);
      } catch (e) {
        toastError(e);
      }
    }));
    const cancelBtn = view2.querySelector("#cancelBtn");
    if (cancelBtn) cancelBtn.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Annuler cette commande ?", message: "Les articles seront remis en vente. Cette action est définitive.", confirmLabel: "Annuler la commande", danger: true });
      if (!ok) return;
      busy(cancelBtn, async () => {
        try {
          await post(`/api/orders/${o.id}/cancel`);
          toast("Commande annulée");
          orderDetail(view2, { id }, query);
        } catch (e) {
          toastError(e);
        }
      });
    });
  }
  async function notifications(view2) {
    setTitle("Notifications");
    if (!state.user) {
      go("#/login?next=%23%2Fnotifications");
      return;
    }
    view2.innerHTML = String(html`${pageHead("Notifications", "#/account")}<div id="nBox"><div class="skeleton"></div></div>`);
    const box = view2.querySelector("#nBox");
    try {
      const r = await get("/api/account/notifications");
      box.innerHTML = r.notifications.length ? String(html`<div class="list">${r.notifications.map((n) => {
        const safeLink = n.link && n.link.startsWith("#/") ? n.link : null;
        const inner = html`<span class="lead">${ic(n.type === "security" ? "shield" : n.type.startsWith("order") ? "box" : n.type.startsWith("favorite") ? "heart" : "bell")}</span>
        <span class="grow"><span class="title">${n.title}${!n.read_at ? html` <span class="status open">Nouveau</span>` : ""}</span>${n.body ? html`<span class="sub sub-line">${n.body}</span>` : ""}<span class="sub sub-line">${fmtDate(n.created_at)}</span></span>`;
        return safeLink ? html`<a class="list-row" href="${safeLink}">${inner}</a>` : html`<div class="list-row">${inner}</div>`;
      })}</div>`) : String(emptyState({ iconName: "bell", title: "Aucune notification", text: "Suivi de commande, alertes de sécurité et alertes favoris apparaîtront ici." }));
      if (r.unread) {
        await post("/api/account/notifications/read");
        await refreshNotifications();
      }
    } catch (e) {
      box.innerHTML = String(emptyState({ iconName: "info", title: "Indisponible", text: e.message }));
    }
  }
  function about(view2) {
    setTitle("À propos");
    view2.innerHTML = String(html`${pageHead("À propos d’Azriel Paradise", "#/")}<div class="card narrow product-desc">
    <p>Azriel Paradise est votre passerelle privilégiée vers les meilleurs fournisseurs chinois. Fondée par Diakité Ismaël, notre mission est de démocratiser l’accès aux produits de qualité pour les revendeurs en Côte d’Ivoire et en Afrique.</p>
    <p>Nous sélectionnons rigoureusement nos partenaires pour vous garantir des produits authentiques et durables. Que vous soyez un revendeur débutant ou expérimenté, notre plateforme vous offre un accès direct à des fournisseurs fiables et testés.</p>
    <p><strong>Nos valeurs :</strong> transparence, qualité et accompagnement personnalisé.</p>
    <p><strong>Notre équipe :</strong> une petite équipe passionnée basée à Abidjan, disponible pour vous aider.</p>
  </div>${footer()}`);
  }

  // ../frontend/js/views/auth.js
  function nextTarget(query) {
    const n = query.get("next");
    return n && n.startsWith("#/") && !n.startsWith("#/login") ? n : "#/account";
  }
  function login(view2, params, query) {
    setTitle("Connexion");
    if (state.user) {
      go(nextTarget(query));
      return;
    }
    view2.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead("Connexion", "#/")}
    <form class="card" id="loginForm" novalidate>
      <div class="field"><label for="identifier">Adresse e-mail ou nom d’utilisateur</label>
        <input id="identifier" name="identifier" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
      ${passwordField({ name: "password", label: "Mot de passe" })}
      <button class="btn primary block" type="submit">Se connecter</button>
      <div class="row between mt-10">
        <a class="link-btn" href="#/forgot">Mot de passe oublié ?</a>
        <a class="link-btn" href="#/register${query.get("next") ? "?next=" + encodeURIComponent(query.get("next")) : ""}">Créer un compte</a>
      </div>
    </form></div>`);
    const form = view2.querySelector("#loginForm");
    form.identifier.focus();
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector("[type=submit]"), async () => {
        clearErrors(form);
        try {
          const me = await post("/api/auth/login", formData(form));
          await afterLogin(me);
          initPrefs();
          toast(`Bienvenue ${me.user.firstName || me.user.username}`);
          go(me.user.role === "admin" && !query.get("next") ? "#/admin" : nextTarget(query));
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
  }
  function register(view2, params, query) {
    setTitle("Créer un compte");
    if (state.user) {
      go("#/account");
      return;
    }
    view2.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead("Créer un compte", "#/login")}
    <form class="card" id="regForm" novalidate>
      <fieldset class="field account-type"><legend>Je m’inscris en tant que</legend>
        <label class="type-card"><input type="radio" name="accountType" value="buyer" checked><span>${ic("bag")}<strong>Acheteur</strong><span class="small muted">J’achète des produits</span></span></label>
        <label class="type-card"><input type="radio" name="accountType" value="seller"><span>${ic("store")}<strong>Vendeur</strong><span class="small muted">Je vends mes produits</span></span></label>
      </fieldset>
      <div id="shopFields" hidden>
        <div class="field"><label for="shopName">Nom de votre boutique</label><input id="shopName" name="shopName" maxlength="80"></div>
        <div class="field"><label for="shopDescription">Ce que vous vendez (facultatif)</label><textarea id="shopDescription" name="shopDescription" maxlength="1000"></textarea></div>
      </div>
      <div class="field"><label for="username">Nom d’utilisateur</label><input id="username" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="30">
        <span class="hint">3 à 30 caractères : lettres, chiffres, point, tiret.</span></div>
      <div class="field"><label for="email">Adresse e-mail</label><input id="email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="phone">Téléphone (facultatif)</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+225 01 02 03 04 05"></div>
      ${passwordField({ name: "password", label: "Mot de passe (8 caractères minimum)", autocomplete: "new-password", minlength: 8 })}
      <button class="btn primary block" type="submit">Créer mon compte</button>
      <p class="small muted center" id="typeHint">Vous pourrez aussi devenir vendeur plus tard depuis votre profil.</p>
    </form></div>`);
    const form = view2.querySelector("#regForm");
    form.username.focus();
    const shopBox = form.querySelector("#shopFields");
    form.querySelectorAll("[name=accountType]").forEach((r) => r.addEventListener("change", () => {
      const seller2 = form.querySelector("[name=accountType]:checked").value === "seller";
      shopBox.hidden = !seller2;
      form.querySelector("#typeHint").textContent = seller2 ? "Votre boutique sera ouverte dès qu’un administrateur aura validé votre demande. Vous pourrez acheter en attendant." : "Vous pourrez aussi devenir vendeur plus tard depuis votre profil.";
    }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector("[type=submit]"), async () => {
        clearErrors(form);
        const data = formData(form);
        if (!data.phone) delete data.phone;
        if (data.accountType !== "seller") {
          delete data.shopName;
          delete data.shopDescription;
        } else if (!data.shopDescription) delete data.shopDescription;
        try {
          const me = await post("/api/auth/register", data);
          if (me.needsConfirmation) {
            view2.innerHTML = String(html`<div class="auth-wrap">${pageHead("Vérifiez vos e-mails", "#/login")}
            <div class="card stack"><p>${me.message}</p>
            <p class="muted small">Adresse : ${data.email}. Pensez à regarder dans les indésirables. Après le clic sur le lien, vous serez connecté automatiquement.</p>
            <a class="btn primary" href="#/login">Aller à la connexion</a></div></div>`);
            return;
          }
          await afterLogin(me);
          initPrefs();
          toast("Compte créé. Bienvenue sur Azriel Paradise !");
          go(nextTarget(query));
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
  }
  function forgot(view2) {
    setTitle("Mot de passe oublié");
    view2.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead("Mot de passe oublié", "#/login")}
    <form class="card" id="fForm" novalidate>
      <p class="muted">Indiquez votre e-mail ou votre nom d’utilisateur.</p>
      <div class="field"><label for="fid">Adresse e-mail ou nom d’utilisateur</label><input id="fid" name="identifier" autocomplete="username" required></div>
      <button class="btn primary block" type="submit">Continuer</button>
      <div id="fMsg" aria-live="polite"></div>
    </form></div>`);
    const form = view2.querySelector("#fForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector("[type=submit]"), async () => {
        clearErrors(form);
        try {
          const r = await post("/api/auth/forgot", formData(form));
          const info = await loadInfo();
          const wa = info.supportWhatsapp;
          view2.querySelector("#fMsg").innerHTML = String(html`<div class="panel mt-12">${r.message}
          ${!r.emailDelivery && wa ? html`<a class="btn whatsapp block mt-10" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, "")}?text=${encodeURIComponent("Bonjour, je souhaite réinitialiser le mot de passe de mon compte Azriel Paradise.")}">${ic("chat")} Contacter le support</a>` : ""}</div>`);
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
  }
  function reset(view2, { token }) {
    setTitle("Nouveau mot de passe");
    view2.innerHTML = String(html`<div class="auth-wrap">
    ${pageHead("Choisir un nouveau mot de passe", "#/login")}
    <form class="card" id="rForm" novalidate>
      ${passwordField({ name: "password", label: "Nouveau mot de passe (8 caractères minimum)", autocomplete: "new-password", minlength: 8 })}
      ${passwordField({ name: "confirm", id: "confirmPw", label: "Confirmer le mot de passe", autocomplete: "new-password" })}
      <button class="btn primary block" type="submit">Enregistrer</button>
    </form></div>`);
    const form = view2.querySelector("#rForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = formData(form);
      if (d.password !== d.confirm) {
        showErrors(form, { message: "Les deux mots de passe ne correspondent pas.", fields: { confirm: "Différent du premier." } });
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const r = await post("/api/auth/reset", { token, password: d.password });
          toast(r.message);
          go("#/login");
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
  }
  async function logout() {
    try {
      await post("/api/auth/logout");
    } catch (e) {
      toastError(e);
      return;
    }
    clearSession();
    initPrefs();
    toast("Vous êtes déconnecté");
    go("#/");
  }
  async function account(view2) {
    setTitle("Mon profil");
    const u = state.user;
    if (!u) {
      view2.innerHTML = String(html`${pageHead("Mon profil", null)}
      ${emptyState({
        iconName: "user",
        title: "Bienvenue sur Azriel Paradise",
        text: "Connectez-vous pour suivre vos commandes, retrouver vos favoris et personnaliser votre compte.",
        action: html`<a class="btn primary" href="#/login">Se connecter</a><a class="btn" href="#/register">Créer un compte</a>`
      })}
      <div class="list narrow">
        <a class="list-row" href="#/settings"><span class="lead">${ic("settings")}</span><span class="grow"><span class="title">Paramètres</span><span class="sub sub-line">Apparence, accessibilité, aide</span></span><span class="chev">${ic("chev")}</span></a>
        ${u.role !== "admin" ? html`<a class="list-row" href="#/contact"><span class="lead">${ic("help")}</span><span class="grow"><span class="title">Écrire à l’équipe Azriel Paradise</span><span class="sub sub-line">Signaler un problème, poser une question</span></span><span class="chev">${ic("chev")}</span></a>` : ""}
        <a class="list-row" href="#/help"><span class="lead">${ic("help")}</span><span class="grow"><span class="title">Aide et assistance</span></span><span class="chev">${ic("chev")}</span></a>
      </div>`);
      return;
    }
    let orderCount = "…";
    view2.innerHTML = String(html`${pageHead("Mon profil", null)}
    <div class="narrow stack">
      <div class="card profile-head">${avatarHtml(u, "lg")}
        <div class="min-0"><div class="title name-lg">${u.name || u.username}</div>
          <div class="muted small">@${u.username}${u.email ? " · " + u.email : ""}</div>
          <div class="row mt-6">
            <span class="status ${u.role === "admin" ? "processing" : "active"}">${{ buyer: "Acheteur", seller: "Vendeur", admin: "Administrateur" }[u.role]}</span>
            ${u.sellerStatus === "pending" ? html`<span class="status pending">Demande vendeur en cours</span>` : ""}
          </div></div></div>
      <div class="stats"><a class="stat plain-link" href="#/orders"><div class="v" id="oc">${orderCount}</div><div class="k">Commandes</div></a>
        <a class="stat plain-link" href="#/favorites"><div class="v">${state.favoriteIds.size}</div><div class="k">Favoris</div></a></div>
      <div class="list">
        ${u.role === "admin" ? html`<a class="list-row" href="#/admin"><span class="lead">${ic("chart")}</span><span class="grow"><span class="title">Administration</span><span class="sub sub-line">Utilisateurs, produits, commandes, paiements</span></span><span class="chev">${ic("chev")}</span></a>` : ""}
        ${hasShop(u) ? html`<a class="list-row" href="#/seller"><span class="lead">${ic("store")}</span><span class="grow"><span class="title">Espace vendeur</span><span class="sub sub-line">${u.shopName || "Ma boutique"}</span></span><span class="chev">${ic("chev")}</span></a>` : ""}
        <a class="list-row" href="#/messages"><span class="lead">${ic("chat")}</span><span class="grow"><span class="title">Messages</span><span class="sub sub-line">Vos conversations avec les vendeurs et clients</span></span><span class="chev">${ic("chev")}</span></a>
        ${hasShop(u) ? html`<a class="list-row" href="#/boutique/${u.id}"><span class="lead">${ic("eye")}</span><span class="grow"><span class="title">Voir ma boutique publique</span>${u.shopVerified ? html`<span class="sub sub-line">Vendeur certifié</span>` : ""}</span><span class="chev">${ic("chev")}</span></a>` : ""}
        <a class="list-row" href="#/orders"><span class="lead">${ic("box")}</span><span class="grow"><span class="title">Mes commandes</span><span class="sub sub-line">Suivi, reçus, paiement</span></span><span class="chev">${ic("chev")}</span></a>
        <a class="list-row" href="#/favorites"><span class="lead">${ic("heart")}</span><span class="grow"><span class="title">Mes favoris</span></span><span class="chev">${ic("chev")}</span></a>
        <a class="list-row" href="#/notifications"><span class="lead">${ic("bell")}</span><span class="grow"><span class="title">Notifications</span>${state.unread ? html`<span class="sub sub-line">${state.unread} non lue(s)</span>` : ""}</span><span class="chev">${ic("chev")}</span></a>
        <a class="list-row" href="#/settings/account"><span class="lead">${ic("user")}</span><span class="grow"><span class="title">Informations personnelles</span></span><span class="chev">${ic("chev")}</span></a>
        <a class="list-row" href="#/settings"><span class="lead">${ic("settings")}</span><span class="grow"><span class="title">Paramètres</span><span class="sub sub-line">Sécurité, apparence, notifications, confidentialité…</span></span><span class="chev">${ic("chev")}</span></a>
        ${u.role === "buyer" && u.sellerStatus !== "pending" && u.sellerStatus !== "revoked" ? html`<a class="list-row" href="#/settings/seller"><span class="lead">${ic("store")}</span><span class="grow"><span class="title">Devenir vendeur</span><span class="sub sub-line">Publiez vos produits après validation</span></span><span class="chev">${ic("chev")}</span></a>` : ""}
        <a class="list-row" href="#/help"><span class="lead">${ic("help")}</span><span class="grow"><span class="title">Aide et assistance</span></span><span class="chev">${ic("chev")}</span></a>
        <button class="list-row danger" type="button" id="logoutBtn"><span class="lead">${ic("logout")}</span><span class="grow"><span class="title">Se déconnecter</span></span></button>
      </div></div>`);
    view2.querySelector("#logoutBtn").addEventListener("click", logout);
    try {
      view2.querySelector("#oc").textContent = (await get("/api/orders")).orders.length;
    } catch {
      view2.querySelector("#oc").textContent = "–";
    }
  }

  // ../frontend/js/views/settings.js
  var SECTIONS = [
    { id: "account", title: "Mon compte", sub: "Photo, nom, e-mail, téléphone", icon: "user", auth: true },
    { id: "security", title: "Sécurité", sub: "Mot de passe, sessions, connexions", icon: "lock", auth: true },
    { id: "appearance", title: "Apparence", sub: "Thème, couleur, taille du texte", icon: "palette" },
    { id: "notifications", title: "Notifications", sub: "Commandes, favoris, offres", icon: "bell", auth: true },
    { id: "privacy", title: "Confidentialité", sub: "Données, consentements, cookies", icon: "shield", auth: true },
    { id: "shopping", title: "Préférences d’achat", sub: "Adresses, livraison, commandes", icon: "bag", auth: true },
    { id: "favorites", title: "Favoris", sub: "Vos produits enregistrés", icon: "heart", auth: true },
    { id: "seller", title: "Paramètres vendeur", sub: "Boutique, coordonnées, ventes", icon: "store", auth: true, sellerOnly: true },
    { id: "accessibility", title: "Langue et accessibilité", sub: "Langue, fuseau, contraste", icon: "globe" },
    { id: "help", title: "Aide et assistance", sub: "FAQ, support, signalement", icon: "help" }
  ];
  var isSeller = () => hasShop(state.user);
  var visibleSections = () => SECTIONS.filter((s) => !s.sellerOnly || isSeller());
  var desktop = () => window.matchMedia("(min-width: 900px)").matches;
  var unavailable = (why = "Indisponible pour le moment") => html`<span class="unavailable">${ic("info")}${why}</span>`;
  function toggle(name, checked, label, { disabled = false } = {}) {
    return html`<label class="switch"><input type="checkbox" role="switch" name="${name}" ${checked ? raw("checked") : ""} ${disabled ? raw("disabled") : ""} aria-label="${label}"><span></span></label>`;
  }
  function setting(title, sub, control) {
    return html`<div class="setting"><div class="grow"><div class="title">${title}</div>${sub ? html`<div class="sub">${sub}</div>` : ""}</div>${control || ""}</div>`;
  }
  function segmented(name, value, options, label) {
    return html`<div class="segmented" role="group" aria-label="${label}">${options.map(([v, l]) => html`<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${value === v}">${l}</button>`)}</div>`;
  }
  function loginPrompt() {
    return emptyState({
      iconName: "lock",
      title: "Connexion requise",
      text: "Ces réglages sont liés à votre compte et enregistrés de façon sécurisée.",
      action: html`<a class="btn primary" href="#/login?next=${encodeURIComponent(location.hash)}">Se connecter</a><a class="link-btn" href="#/register">Créer un compte</a>`
    });
  }
  async function settings(view2, params) {
    const sectionId = params.section || null;
    const sections = visibleSections();
    const section = SECTIONS.find((s) => s.id === sectionId);
    if (!section && desktop()) {
      go(`#/settings/${state.user ? "account" : "appearance"}`);
      return;
    }
    if (sectionId && !section) {
      go("#/settings");
      return;
    }
    setTitle(section ? section.title : "Paramètres");
    view2.innerHTML = String(html`
    <div class="page-head">${backButton(section ? "#/settings" : "#/account")}<h1>${section && !desktop() ? section.title : "Paramètres"}</h1></div>
    <div class="settings ${section ? "has-section" : ""}">
      <nav class="settings-nav" aria-label="Catégories de paramètres">
        <div class="list">${sections.map((s) => html`<a class="list-row" href="#/settings/${s.id}" ${s.id === sectionId ? raw('aria-current="page"') : ""}>
          <span class="lead">${ic(s.icon)}</span><span class="grow"><span class="title">${s.title}</span><span class="sub sub-line">${s.sub}</span></span><span class="chev">${ic("chev")}</span></a>`)}</div>
        ${state.user ? "" : html`<p class="small muted note-pad">Les réglages d’apparence s’appliquent à ce navigateur. Connectez-vous pour les retrouver sur tous vos appareils.</p>`}
      </nav>
      <section class="settings-content settings-section" id="settingsContent" aria-live="polite">
        ${section ? html`<h2 class="desktop-only">${section.title}</h2>` : ""}
        <div id="sectionBody"></div>
      </section>
    </div>`);
    if (!section) return;
    const body = view2.querySelector("#sectionBody");
    if (section.auth && !state.user) {
      body.innerHTML = String(loginPrompt());
      return;
    }
    try {
      await RENDER[section.id](body);
    } catch (e) {
      body.innerHTML = String(emptyState({ iconName: "info", title: "Chargement impossible", text: e.message }));
    }
  }
  function bindPrefToggles(root, map) {
    root.querySelectorAll('input[role="switch"]').forEach((inp) => {
      const key = map[inp.name];
      if (!key) return;
      inp.addEventListener("change", async () => {
        inp.disabled = true;
        try {
          await savePrefs({ [key]: inp.checked });
          toast("Préférence enregistrée");
        } catch (e) {
          inp.checked = !inp.checked;
          toastError(e);
        } finally {
          inp.disabled = false;
        }
      });
    });
  }
  function bindSegments(root, onChange) {
    root.querySelectorAll("[data-seg]").forEach((b) => b.addEventListener("click", async () => {
      const group = root.querySelectorAll(`[data-seg="${b.dataset.seg}"]`);
      const prev = [...group].find((x) => x.getAttribute("aria-pressed") === "true");
      group.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      try {
        await onChange(b.dataset.seg, b.dataset.v);
        toast("Préférence enregistrée");
      } catch (e) {
        group.forEach((x) => x.setAttribute("aria-pressed", String(x === prev)));
        toastError(e);
      }
    }));
  }
  var RENDER = {};
  RENDER.account = async (body) => {
    const u = state.user;
    body.innerHTML = String(html`
    <h2>Photo de profil</h2>
    <div class="settings-group"><div class="setting">${avatarHtml(u, "lg")}
      <div class="grow"><div class="title">${u.name || u.username}</div><div class="sub">JPEG, PNG ou WebP, 5 Mo maximum. L’image est recadrée et ses métadonnées supprimées.</div></div>
      <label class="btn sm" for="avatarFile">${ic("camera")} Changer</label><input id="avatarFile" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only">
      ${u.avatarUrl ? html`<button class="btn sm danger" type="button" id="avatarDel">Retirer</button>` : ""}
    </div></div>

    <h2>Informations personnelles</h2>
    <form class="settings-group" id="profileForm" novalidate><div class="setting block">
      <div class="form-grid two">
        <div class="field"><label for="firstName">Prénom</label><input id="firstName" name="firstName" autocomplete="given-name" maxlength="60" value="${u.firstName || ""}"></div>
        <div class="field"><label for="lastName">Nom</label><input id="lastName" name="lastName" autocomplete="family-name" maxlength="60" value="${u.lastName || ""}"></div>
      </div>
      <div class="field"><label for="phone">Numéro de téléphone</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${u.phone || ""}" placeholder="+225 01 02 03 04 05"></div>
      <div class="field"><span class="label">Nom d’utilisateur</span><input value="${u.username}" disabled aria-label="Nom d’utilisateur"><span class="hint">Identifiant de connexion, non modifiable.</span></div>
      <button class="btn primary" type="submit">Enregistrer</button>
    </div></form>

    <h2>Adresse e-mail</h2>
    <div class="settings-group">${setting(u.email || "Aucune adresse", "Utilisée pour la connexion et la récupération du mot de passe.", html`<button class="btn sm" type="button" id="emailBtn">${ic("edit")} Modifier</button>`)}</div>

    <h2>Mot de passe</h2>
    <div class="settings-group">
      ${setting("Changer le mot de passe", "Depuis la rubrique Sécurité.", html`<a class="btn sm" href="#/settings/security">Ouvrir</a>`)}
      ${setting("Mot de passe oublié", "Récupération par e-mail ou via le support.", html`<a class="btn sm" href="#/forgot">Récupérer</a>`)}
    </div>

    <h2>Mes données</h2>
    <div class="settings-group">
      ${setting("Télécharger mes données", "Fichier JSON : compte, préférences, adresses, favoris, commandes, historique.", html`<button class="btn sm" type="button" id="exportBtn">${ic("download")} Télécharger</button>`)}
      ${setting("Supprimer mon compte", "Vos données personnelles sont effacées. Les commandes sont conservées de façon anonyme (obligations comptables).", u.role === "admin" ? unavailable("Non disponible pour un administrateur") : html`<button class="btn sm danger" type="button" id="deleteBtn">${ic("trash")} Supprimer</button>`)}
    </div>`);
    const file = body.querySelector("#avatarFile");
    file.addEventListener("change", async () => {
      if (!file.files[0]) return;
      const fd = new FormData();
      fd.append("images", file.files[0]);
      try {
        const r = await post("/api/account/avatar", fd);
        state.user = r.user;
        emit();
        toast("Photo de profil mise à jour");
        RENDER.account(body);
      } catch (e) {
        toastError(e);
      }
    });
    const avDel = body.querySelector("#avatarDel");
    if (avDel) avDel.addEventListener("click", () => busy(avDel, async () => {
      try {
        const r = await del("/api/account/avatar");
        state.user = r.user;
        emit();
        toast("Photo retirée");
        RENDER.account(body);
      } catch (e) {
        toastError(e);
      }
    }));
    const pf = body.querySelector("#profileForm");
    pf.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(pf.querySelector("[type=submit]"), async () => {
        clearErrors(pf);
        try {
          const r = await patch("/api/account/profile", formData(pf));
          state.user = r.user;
          emit();
          toast("Informations enregistrées");
        } catch (err) {
          showErrors(pf, err);
        }
      });
    });
    body.querySelector("#emailBtn").addEventListener("click", () => {
      const m = openModal(html`<h2>Modifier l’adresse e-mail</h2><form id="emForm" novalidate>
      <div class="field"><label for="newEmail">Nouvelle adresse</label><input id="newEmail" name="email" type="email" autocomplete="email" required></div>
      ${passwordField({ name: "password", id: "emPw", label: "Mot de passe actuel (confirmation)" })}
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: "Modifier l’adresse e-mail" });
      const f = m.el.querySelector("form");
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        busy(f.querySelector("[type=submit]"), async () => {
          try {
            const r = await patch("/api/account/email", formData(f));
            state.user = r.user;
            emit();
            m.close();
            toast("Adresse e-mail modifiée");
            RENDER.account(body);
          } catch (err) {
            showErrors(f, err);
          }
        });
      });
    });
    body.querySelector("#exportBtn").addEventListener("click", (e) => busy(e.currentTarget, async () => {
      try {
        const res = await api("GET", "/api/account/export", void 0, { raw: true });
        if (!res.ok) throw new Error("Export impossible.");
        const blob = await res.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `azriel-paradise-mes-donnees.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
        toast("Export téléchargé");
      } catch (err) {
        toastError(err);
      }
    }));
    const delBtn = body.querySelector("#deleteBtn");
    if (delBtn) delBtn.addEventListener("click", () => {
      const m = openModal(html`<h2>Supprimer définitivement mon compte</h2>
      <p class="muted">Vos informations personnelles, favoris, adresses et sessions seront effacés. Cette action est irréversible.</p>
      <form id="delForm" novalidate>${passwordField({ name: "password", id: "delPw", label: "Mot de passe (confirmation)" })}
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn danger" type="submit">Supprimer mon compte</button></div></form>`, { label: "Supprimer mon compte" });
      const f = m.el.querySelector("form");
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        busy(f.querySelector("[type=submit]"), async () => {
          try {
            await del("/api/account", formData(f));
            m.close();
            clearSession();
            initPrefs();
            toast("Compte supprimé");
            go("#/");
          } catch (err) {
            showErrors(f, err);
          }
        });
      });
    });
  };
  RENDER.security = async (body) => {
    const [{ sessions }, { logins }] = await Promise.all([get("/api/account/sessions"), get("/api/account/logins")]);
    const others = sessions.filter((s) => !s.current).length;
    const device = (ua) => {
      if (!ua) return "Appareil inconnu";
      const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Mac OS/i.test(ua) ? "macOS" : /Linux/i.test(ua) ? "Linux" : "";
      const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Navigateur";
      return os ? `${br} · ${os}` : br;
    };
    const reasons = { password: "mot de passe incorrect", locked: "compte verrouillé", suspended: "compte suspendu", banned: "compte banni" };
    body.innerHTML = String(html`
    <h2>Modifier le mot de passe</h2>
    <form class="settings-group" id="pwForm" novalidate><div class="setting block">
      ${passwordField({ name: "currentPassword", id: "curPw", label: "Mot de passe actuel" })}
      ${passwordField({ name: "newPassword", id: "newPw", label: "Nouveau mot de passe (8 caractères minimum)", autocomplete: "new-password", minlength: 8 })}
      <p class="hint">Vos autres appareils seront déconnectés automatiquement.</p>
      <button class="btn primary" type="submit">Modifier le mot de passe</button>
    </div></form>

    <h2>Authentification à deux facteurs</h2>
    <div class="settings-group">${setting("Double authentification", "Code de vérification en plus du mot de passe.", unavailable("Bientôt disponible"))}</div>

    <h2>Sessions actives</h2>
    <div class="settings-group">
      ${sessions.map((s) => html`<div class="setting"><div class="grow"><div class="title">${device(s.userAgent)}${s.current ? html` <span class="status active">Cet appareil</span>` : ""}</div>
        <div class="sub">Dernière activité : ${fmtDate(s.lastSeenAt)} · connecté le ${fmtDate(s.createdAt, { time: false })}${s.ip ? " · IP " + s.ip : ""}</div></div>
        ${s.current ? "" : html`<button class="remove-x" type="button" data-revoke="${s.id}" aria-label="Déconnecter cet appareil">${ic("x")}</button>`}</div>`)}
      ${setting("Déconnecter les autres appareils", others ? `${others} autre(s) session(s) active(s).` : "Aucune autre session active.", html`<button class="btn sm danger" type="button" id="revokeAll" ${others ? "" : raw("disabled")}>Déconnecter</button>`)}
    </div>

    <h2>Historique des connexions</h2>
    <div class="settings-group">${logins.length ? logins.map((l) => html`<div class="setting"><span class="status ${l.success ? "active" : "cancelled"}">${l.success ? "Réussie" : "Échouée"}</span>
      <div class="grow"><div class="title">${device(l.user_agent)}</div><div class="sub">${fmtDate(l.created_at)}${l.ip ? " · IP " + l.ip : ""}${!l.success && l.reason ? " · " + (reasons[l.reason] || l.reason) : ""}</div></div></div>`) : setting("Aucune connexion enregistrée", "", "")}</div>

    <h2>Alertes de sécurité</h2>
    <div class="settings-group">${setting("Alertes de sécurité", "Nouvel appareil, changement de mot de passe ou d’e-mail, verrouillage après échecs. Toujours actives pour votre protection.", toggle("sec", true, "Alertes de sécurité", { disabled: true }))}</div>`);
    const pw = body.querySelector("#pwForm");
    pw.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(pw.querySelector("[type=submit]"), async () => {
        clearErrors(pw);
        try {
          const r = await post("/api/account/password", formData(pw));
          toast(r.otherSessionsClosed ? `Mot de passe modifié · ${r.otherSessionsClosed} appareil(s) déconnecté(s)` : "Mot de passe modifié");
          RENDER.security(body);
        } catch (err) {
          showErrors(pw, err);
        }
      });
    });
    body.querySelectorAll("[data-revoke]").forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      try {
        await del(`/api/account/sessions/${b.dataset.revoke}`);
        toast("Appareil déconnecté");
        RENDER.security(body);
      } catch (e) {
        toastError(e);
      }
    })));
    const all = body.querySelector("#revokeAll");
    all.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Déconnecter les autres appareils ?", message: "Ils devront se reconnecter avec votre mot de passe.", confirmLabel: "Déconnecter", danger: true });
      if (!ok) return;
      busy(all, async () => {
        try {
          const r = await del("/api/account/sessions");
          toast(`${r.closed} appareil(s) déconnecté(s)`);
          RENDER.security(body);
        } catch (e) {
          toastError(e);
        }
      });
    });
  };
  var ACCENTS = [["ocean", "Bleu Azriel (d’origine)", "#3b82f6"], ["emerald", "Émeraude", "#10b981"], ["rose", "Rose", "#ec4899"], ["purple", "Violet", "#8b5cf6"], ["amber", "Ambre", "#f59e0b"], ["pearl", "Perle", "#94a3b8"]];
  RENDER.appearance = async (body) => {
    const p = currentPrefs();
    body.innerHTML = String(html`
    <h2>Thème</h2>
    <div class="settings-group"><div class="setting block">
      ${segmented("theme", p.theme, [["dark", "Sombre"], ["light", "Clair"], ["system", "Automatique"]], "Thème")}
      <p class="hint">« Automatique » suit le réglage de votre appareil.</p></div></div>
    <h2>Couleur principale</h2>
    <div class="settings-group"><div class="setting block">
      <div class="swatches" role="group" aria-label="Couleur principale">${ACCENTS.map(([v, l, c]) => html`<button class="swatch" type="button" data-accent="${v}" aria-pressed="${p.accent === v}" aria-label="${l}" title="${l}"></button>`)}</div>
      <p class="hint">Le bleu d’origine d’Azriel Paradise est la couleur par défaut.</p></div></div>
    <h2>Taille du texte</h2>
    <div class="settings-group"><div class="setting block">${segmented("textSize", p.textSize, [["normal", "Normale"], ["large", "Grande"], ["xlarge", "Très grande"]], "Taille du texte")}</div></div>
    <h2>Animations et navigation</h2>
    <div class="settings-group">
      <div class="setting block"><div class="title">Réduire les animations</div><div class="sub mb-8">« Système » respecte le réglage d’accessibilité de votre appareil.</div>
        ${segmented("reduceMotion", p.reduceMotion, [["system", "Système"], ["on", "Réduites"], ["off", "Normales"]], "Réduire les animations")}</div>
      ${setting("Libellés de la barre du bas", "Afficher « Accueil », « Favoris »… sous les icônes.", toggle("navLabels", p.navLabels !== false, "Libellés de la barre du bas"))}
    </div>
    <h2>Restauration</h2>
    <div class="settings-group">${setting("Paramètres d’affichage par défaut", "Thème sombre, bleu d’origine, texte normal. Vos notifications et consentements ne sont pas modifiés.", html`<button class="btn sm" type="button" id="resetBtn">Restaurer</button>`)}</div>`);
    bindSegments(body, (k, v) => savePrefs({ [k]: v }));
    body.querySelectorAll("[data-accent]").forEach((b) => b.addEventListener("click", async () => {
      const all = body.querySelectorAll("[data-accent]");
      const prev = [...all].find((x) => x.getAttribute("aria-pressed") === "true");
      all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      try {
        await savePrefs({ accent: b.dataset.accent });
        toast("Couleur enregistrée");
      } catch (e) {
        all.forEach((x) => x.setAttribute("aria-pressed", String(x === prev)));
        toastError(e);
      }
    }));
    bindPrefToggles(body, { navLabels: "navLabels" });
    const rb = body.querySelector("#resetBtn");
    rb.addEventListener("click", () => busy(rb, async () => {
      try {
        await resetDisplayPrefs();
        toast("Affichage par défaut restauré");
        RENDER.appearance(body);
      } catch (e) {
        toastError(e);
      }
    }));
  };
  RENDER.notifications = async (body) => {
    const p = currentPrefs();
    body.innerHTML = String(html`
    <h2>Dans l’application</h2>
    <div class="settings-group">
      ${setting("Commandes, paiements et livraisons", "Confirmation, paiement validé, expédition, livraison.", toggle("notifOrders", p.notifOrders, "Commandes, paiements et livraisons"))}
      ${isSeller() ? setting("Ventes et activité vendeur", "Nouvelle vente payée, décisions de l’administration sur vos produits.", toggle("notifSeller", p.notifSeller, "Ventes et activité vendeur")) : ""}
      ${setting("Alertes favoris", "Baisse de prix ou retour en stock d’un produit de vos favoris.", toggle("notifFavorites", p.notifFavorites, "Alertes favoris"))}
      ${setting("Alertes de sécurité", "Toujours actives (connexion inhabituelle, mot de passe modifié…).", toggle("sec", true, "Alertes de sécurité", { disabled: true }))}
    </div>
    <h2>Offres commerciales</h2>
    <div class="settings-group">
      ${setting("Promotions et offres", p.marketingConsentAt ? `Consentement donné le ${fmtDate(p.marketingConsentAt)}. Vous pouvez le retirer à tout moment.` : "Désactivé par défaut : nous ne vous envoyons des offres qu’avec votre accord.", toggle("notifPromos", p.notifPromos, "Promotions et offres"))}
    </div>
    <h2>Autres canaux</h2>
    <div class="settings-group">
      ${setting("Notifications par e-mail", "Envoi des notifications par e-mail.", unavailable())}
      ${setting("Notifications push", "Alertes sur l’écran de votre téléphone.", unavailable())}
    </div>
    <p class="hint">Les messages essentiels (sécurité, validation de compte vendeur) sont toujours envoyés.</p>`);
    bindPrefToggles(body, { notifOrders: "notifOrders", notifSeller: "notifSeller", notifFavorites: "notifFavorites", notifPromos: "notifPromos" });
    body.querySelector('[name="notifPromos"]').addEventListener("change", () => setTimeout(() => RENDER.notifications(body), 400));
  };
  RENDER.privacy = async (body) => {
    const p = currentPrefs();
    const u = state.user;
    body.innerHTML = String(html`
    <h2>Visibilité du profil</h2>
    <div class="settings-group">
      ${setting("Profil acheteur", "Votre profil acheteur n’est jamais public : seuls vous et l’administration y avez accès.", html`<span class="status active">Privé</span>`)}
      ${hasShop(u) ? setting("Boutique", `Le nom et la description de votre boutique (« ${u.shopName || ""} ») sont visibles sur vos produits.`, html`<a class="btn sm" href="#/settings/seller">Gérer</a>`) : ""}
    </div>
    <h2>Consentements</h2>
    <div class="settings-group">
      ${setting("Personnalisation", "Enregistrer mes recherches et les produits consultés pour améliorer mes recommandations. Désactivé : plus rien n’est enregistré.", toggle("personalization", p.personalization, "Personnalisation"))}
      ${setting("Offres commerciales", p.notifPromos ? `Accordé le ${fmtDate(p.marketingConsentAt)}` : "Non accordé", html`<a class="btn sm" href="#/settings/notifications">Modifier</a>`)}
    </div>
    <h2>Cookies</h2>
    <div class="settings-group">
      ${setting("Cookie de session (essentiel)", "Garde votre connexion active. Protégé (HttpOnly), sans publicité ni pistage.", html`<span class="status active">Nécessaire</span>`)}
      ${setting("Stockage local", "Préférences d’affichage et panier visiteur, conservés uniquement dans ce navigateur.", html`<span class="status active">Nécessaire</span>`)}
      ${setting("Cookies publicitaires ou de mesure d’audience", "Azriel Paradise n’en utilise aucun.", html`<span class="status">Aucun</span>`)}
    </div>
    <h2>Contrôle de mes données</h2>
    <div class="settings-group">
      ${setting("Effacer mon historique", "Recherches et produits consultés.", html`<button class="btn sm" type="button" id="histBtn">Effacer</button>`)}
      ${setting("Exporter mes données", "Téléchargement au format JSON.", html`<a class="btn sm" href="#/settings/account">Ouvrir</a>`)}
      ${setting("Supprimer mon compte", "Depuis la rubrique Mon compte.", html`<a class="btn sm danger" href="#/settings/account">Ouvrir</a>`)}
      ${setting("Politique de confidentialité", "", html`<a class="btn sm" href="#/legal/privacy">Lire</a>`)}
    </div>`);
    bindPrefToggles(body, { personalization: "personalization" });
    const hb = body.querySelector("#histBtn");
    hb.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Effacer votre historique ?", message: "Vos recherches et produits consultés seront supprimés.", confirmLabel: "Effacer", danger: true });
      if (ok) busy(hb, async () => {
        try {
          await del("/api/account/history");
          toast("Historique effacé");
        } catch (e) {
          toastError(e);
        }
      });
    });
  };
  RENDER.shopping = async (body) => {
    const [{ addresses }, { modes }] = await Promise.all([get("/api/account/addresses"), get("/api/orders/shipping-modes")]);
    const u = state.user;
    body.innerHTML = String(html`
    <h2>Adresses de livraison</h2>
    <div class="settings-group">
      ${addresses.length ? addresses.map((a) => html`<div class="setting"><div class="grow"><div class="title">${a.label} ${a.is_default ? html`<span class="status active">Principale</span>` : ""}</div>
        <div class="sub">${a.recipient} · ${a.phone}<br>${a.line}, ${a.city}</div></div>
        ${a.is_default ? "" : html`<button class="btn sm" type="button" data-default="${a.id}">Principale</button>`}
        <button class="btn sm" type="button" data-edit="${a.id}">${ic("edit")}<span class="sr-only">Modifier</span></button>
        <button class="remove-x" type="button" data-del="${a.id}" aria-label="Supprimer l’adresse ${a.label}">${ic("x")}</button></div>`) : setting("Aucune adresse enregistrée", "Ajoutez une adresse pour la retrouver lors de vos commandes.", "")}
      <div class="setting"><button class="btn primary" type="button" id="addAddr">${ic("plus")} Ajouter une adresse</button></div>
    </div>
    <h2>Livraison</h2>
    <form class="settings-group" id="delivForm"><div class="setting block"><div class="field"><label for="preferredDelivery">Mode de livraison préféré</label>
      <select id="preferredDelivery" name="preferredDelivery"><option value="">Aucune préférence</option>${modes.map((m) => html`<option value="${m.id}" ${u.preferredDelivery === m.id ? raw("selected") : ""}>${m.label}</option>`)}</select>
      <span class="hint">Présélectionné lors de vos prochaines commandes.</span></div></div></form>
    <h2>Langue et devise</h2>
    <div class="settings-group">
      ${setting("Langue", "Seule langue proposée actuellement.", html`<span class="status">Français</span>`)}
      ${setting("Devise", "Paiements en franc CFA (XOF) via Wave.", html`<span class="status">FCFA</span>`)}
    </div>
    <h2>Paiement</h2>
    <div class="settings-group">${setting("Moyens de paiement enregistrés", "Chaque paiement est effectué directement dans Wave ; aucune donnée bancaire n’est conservée par Azriel Paradise.", unavailable("Non proposé"))}</div>
    <h2>Commandes</h2>
    <div class="settings-group">${setting("Historique des commandes", "Suivi, reçus et paiement.", html`<a class="btn sm" href="#/orders">Voir</a>`)}</div>`);
    const sel = body.querySelector("#preferredDelivery");
    sel.addEventListener("change", async () => {
      try {
        const r = await patch("/api/account/profile", { preferredDelivery: sel.value });
        state.user = r.user;
        emit();
        toast("Préférence de livraison enregistrée");
      } catch (e) {
        toastError(e);
      }
    });
    const byId = new Map(addresses.map((a) => [String(a.id), a]));
    const openForm = (a) => {
      const m = openModal(html`<h2>${a ? "Modifier l’adresse" : "Nouvelle adresse"}</h2><form novalidate>
      <div class="field"><label for="aLabel">Nom de l’adresse</label><input id="aLabel" name="label" required maxlength="40" placeholder="Maison, Bureau…" value="${a ? a.label : ""}"></div>
      <div class="field"><label for="aRec">Destinataire</label><input id="aRec" name="recipient" required autocomplete="name" value="${a ? a.recipient : u.name || ""}"></div>
      <div class="field"><label for="aPhone">Téléphone</label><input id="aPhone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" value="${a ? a.phone : u.phone || ""}"></div>
      <div class="field"><label for="aLine">Adresse</label><input id="aLine" name="line" required autocomplete="street-address" placeholder="Quartier, rue, repère" value="${a ? a.line : ""}"></div>
      <div class="field"><label for="aCity">Ville</label><input id="aCity" name="city" required autocomplete="address-level2" value="${a ? a.city : "Abidjan"}"></div>
      <label class="row"><input type="checkbox" name="isDefault" ${a && a.is_default ? raw("checked") : ""}> Adresse principale</label>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: "Adresse" });
      const f = m.el.querySelector("form");
      f.addEventListener("submit", (e) => {
        e.preventDefault();
        busy(f.querySelector("[type=submit]"), async () => {
          try {
            if (a) await put(`/api/account/addresses/${a.id}`, formData(f));
            else await post("/api/account/addresses", formData(f));
            m.close();
            toast("Adresse enregistrée");
            RENDER.shopping(body);
          } catch (err) {
            showErrors(f, err);
          }
        });
      });
    };
    body.querySelector("#addAddr").addEventListener("click", () => openForm(null));
    body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => openForm(byId.get(b.dataset.edit))));
    body.querySelectorAll("[data-default]").forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      try {
        await post(`/api/account/addresses/${b.dataset.default}/default`);
        toast("Adresse principale modifiée");
        RENDER.shopping(body);
      } catch (e) {
        toastError(e);
      }
    })));
    body.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Supprimer cette adresse ?", message: byId.get(b.dataset.del).line, confirmLabel: "Supprimer", danger: true });
      if (ok) busy(b, async () => {
        try {
          await del(`/api/account/addresses/${b.dataset.del}`);
          toast("Adresse supprimée");
          RENDER.shopping(body);
        } catch (e) {
          toastError(e);
        }
      });
    }));
  };
  RENDER.favorites = async (body) => {
    const { products } = await get("/api/favorites");
    const p = currentPrefs();
    body.innerHTML = String(html`
    <div class="settings-group">
      ${setting("Mes favoris", `${products.length} produit(s) enregistré(s).`, html`<a class="btn sm primary" href="#/favorites">Consulter</a>`)}
      ${setting("Ajouter ou retirer", "Touchez le cœur sur une fiche produit ou la croix dans la liste des favoris.", "")}
      ${setting("Synchronisation", "Vos favoris sont liés à votre compte : ils sont identiques sur tous vos appareils.", html`<span class="status active">Active</span>`)}
      ${setting("Alertes prix et disponibilité", p.notifFavorites ? "Activées : vous êtes prévenu des baisses de prix et retours en stock." : "Désactivées.", html`<a class="btn sm" href="#/settings/notifications">Régler</a>`)}
      ${products.length ? setting("Vider mes favoris", "Retire tous les produits de la liste.", html`<button class="btn sm danger" type="button" id="clearFav">Tout retirer</button>`) : ""}
    </div>`);
    const c = body.querySelector("#clearFav");
    if (c) c.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Retirer tous vos favoris ?", message: `${products.length} produit(s) seront retirés.`, confirmLabel: "Tout retirer", danger: true });
      if (ok) busy(c, async () => {
        try {
          await del("/api/favorites");
          state.favoriteIds = /* @__PURE__ */ new Set();
          emit();
          toast("Favoris vidés");
          RENDER.favorites(body);
        } catch (e) {
          toastError(e);
        }
      });
    });
  };
  RENDER.seller = async (body) => {
    const u = state.user;
    if (!hasShop(u)) {
      if (u.role === "admin") {
        body.innerHTML = String(emptyState({ iconName: "store", title: "Compte administrateur", text: "Un compte administrateur ne peut pas ouvrir de boutique." }));
        return;
      }
      if (u.sellerStatus === "pending") {
        body.innerHTML = String(emptyState({ iconName: "clock", title: "Demande en cours d’examen", text: `Boutique « ${u.shopName || ""} ». Vous serez notifié dès qu’un administrateur aura validé votre demande.` }));
        return;
      }
      if (u.sellerStatus === "revoked") {
        body.innerHTML = String(emptyState({ iconName: "info", title: "Droits vendeur retirés", text: "Contactez l’administration depuis la rubrique Aide." }));
        return;
      }
      body.innerHTML = String(html`<h2>Devenir vendeur</h2><form class="settings-group" id="reqForm" novalidate><div class="setting block">
      ${u.sellerStatus === "rejected" ? html`<div class="form-error">Votre précédente demande a été refusée. Vous pouvez en envoyer une nouvelle.</div>` : ""}
      <p class="muted">Votre demande sera examinée par l’administration. Une fois validée, vous pourrez publier et gérer vos produits.</p>
      <div class="field"><label for="shopName">Nom de la boutique</label><input id="shopName" name="shopName" required minlength="2" maxlength="80"></div>
      <div class="field"><label for="shopDescription">Description (facultatif)</label><textarea id="shopDescription" name="shopDescription" maxlength="1000"></textarea></div>
      <button class="btn primary" type="submit">Envoyer ma demande</button></div></form>`);
      const f2 = body.querySelector("#reqForm");
      f2.addEventListener("submit", (e) => {
        e.preventDefault();
        busy(f2.querySelector("[type=submit]"), async () => {
          clearErrors(f2);
          try {
            const r = await post("/api/account/seller-request", formData(f2));
            state.user = r.user;
            emit();
            toast(r.message);
            RENDER.seller(body);
          } catch (err) {
            showErrors(f2, err);
          }
        });
      });
      return;
    }
    body.innerHTML = String(html`
    <h2>Boutique</h2>
    <div class="settings-group"><div class="setting">
      <span class="avatar lg">${u.shopLogoUrl ? html`<img src="${safeImg(u.shopLogoUrl) || u.shopLogoUrl}" alt="" loading="lazy" decoding="async" width="92" height="92">` : ic("store")}</span>
      <div class="grow"><div class="title">Logo de la boutique</div><div class="sub">Image carrée recommandée, 5 Mo maximum.</div></div>
      <label class="btn sm" for="logoFile">${ic("camera")} Changer</label><input id="logoFile" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only">
      ${u.shopLogoUrl ? html`<button class="btn sm danger" type="button" id="logoDel">Retirer</button>` : ""}
    </div></div>
    <form class="settings-group" id="shopForm" novalidate><div class="setting block">
      <div class="field"><label for="shopName">Nom de la boutique</label><input id="shopName" name="shopName" required maxlength="80" value="${u.shopName || ""}"></div>
      <div class="field"><label for="shopDescription">Description</label><textarea id="shopDescription" name="shopDescription" maxlength="1000">${u.shopDescription || ""}</textarea></div>
      <div class="form-grid two">
        <div class="field"><label for="shopPhone">Téléphone professionnel</label><input id="shopPhone" name="shopPhone" type="tel" inputmode="tel" value="${u.shopPhone || ""}"></div>
        <div class="field"><label for="shopEmail">E-mail professionnel</label><input id="shopEmail" name="shopEmail" type="email" value="${u.shopEmail || ""}"></div>
      </div>
      <div class="field"><label for="shopPreparationDays">Délai de préparation des commandes (jours)</label><input id="shopPreparationDays" name="shopPreparationDays" type="number" min="0" max="60" inputmode="numeric" value="${u.shopPreparationDays ?? ""}"></div>
      <button class="btn primary" type="submit">Enregistrer</button></div></form>
    <h2>Activité</h2>
    <div class="settings-group">
      ${setting("Fermeture temporaire", u.shopClosed ? "Boutique fermée : vos produits sont masqués du catalogue." : "Masque tous vos produits du catalogue sans les supprimer.", toggle("shopClosed", u.shopClosed, "Fermeture temporaire de la boutique"))}
      ${setting("Gestion des produits", "Ajouter, modifier, photos, stock.", html`<a class="btn sm primary" href="#/seller">Ouvrir l’espace vendeur</a>`)}
      ${setting("Notifications de ventes", "Réglées dans Notifications.", html`<a class="btn sm" href="#/settings/notifications">Régler</a>`)}
      ${setting("Informations de versement", "Les reversements aux vendeurs sont gérés directement avec l’administration ; aucune coordonnée bancaire n’est stockée sur le site.", unavailable("Géré par l’administration"))}
    </div>`);
    const logo = body.querySelector("#logoFile");
    logo.addEventListener("change", async () => {
      if (!logo.files[0]) return;
      const fd = new FormData();
      fd.append("images", logo.files[0]);
      try {
        const r = await post("/api/seller/logo", fd);
        state.user = r.user;
        emit();
        toast("Logo mis à jour");
        RENDER.seller(body);
      } catch (e) {
        toastError(e);
      }
    });
    const ld = body.querySelector("#logoDel");
    if (ld) ld.addEventListener("click", () => busy(ld, async () => {
      try {
        const r = await del("/api/seller/logo");
        state.user = r.user;
        emit();
        toast("Logo retiré");
        RENDER.seller(body);
      } catch (e) {
        toastError(e);
      }
    }));
    const f = body.querySelector("#shopForm");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(f.querySelector("[type=submit]"), async () => {
        clearErrors(f);
        const d = formData(f);
        d.shopPreparationDays = d.shopPreparationDays === "" ? void 0 : Number(d.shopPreparationDays);
        try {
          const r = await patch("/api/seller/profile", d);
          state.user = r.user;
          emit();
          toast("Boutique enregistrée");
        } catch (err) {
          showErrors(f, err);
        }
      });
    });
    const closed = body.querySelector('[name="shopClosed"]');
    closed.addEventListener("change", async () => {
      closed.disabled = true;
      try {
        const r = await patch("/api/seller/profile", { shopClosed: closed.checked });
        state.user = r.user;
        emit();
        toast(closed.checked ? "Boutique fermée temporairement" : "Boutique rouverte");
        RENDER.seller(body);
      } catch (e) {
        closed.checked = !closed.checked;
        toastError(e);
      } finally {
        closed.disabled = false;
      }
    });
  };
  RENDER.accessibility = async (body) => {
    const p = currentPrefs();
    const zones = [["Africa/Abidjan", "Abidjan (GMT)"], ["Africa/Dakar", "Dakar (GMT)"], ["Africa/Lagos", "Lagos (GMT+1)"], ["Europe/Paris", "Paris"], ["UTC", "UTC"]];
    body.innerHTML = String(html`
    <h2>Langue et région</h2>
    <div class="settings-group">
      ${setting("Langue de l’interface", "Le site est disponible en français uniquement pour le moment.", html`<span class="status">Français</span>`)}
      ${setting("Pays", "Livraison disponible en Côte d’Ivoire pour le moment.", html`<span class="status">Côte d’Ivoire</span>`)}
      <div class="setting block"><div class="field"><label for="tz">Fuseau horaire</label><select id="tz">${zones.map(([v, l]) => html`<option value="${v}" ${p.timezone === v ? raw("selected") : ""}>${l}</option>`)}</select><span class="hint">Utilisé pour afficher les dates de vos commandes et connexions.</span></div></div>
      <div class="setting block"><div class="title mb-8">Format de date</div>
        ${segmented("dateFormat", p.dateFormat, [["short", "Court (16/10/2026)"], ["long", "Long (vendredi 16 octobre 2026)"]], "Format de date")}</div>
    </div>
    <h2>Lisibilité</h2>
    <div class="settings-group">
      ${setting("Contraste élevé", "Bordures et textes secondaires plus marqués.", toggle("highContrast", p.highContrast, "Contraste élevé"))}
      ${setting("Taille du texte", "Réglée dans Apparence.", html`<a class="btn sm" href="#/settings/appearance">Régler</a>`)}
    </div>
    <h2>Navigation</h2>
    <div class="settings-group">
      ${setting("Navigation au clavier", "Tab / Maj+Tab pour parcourir, Entrée pour activer, Échap pour fermer une fenêtre. Un lien « Aller au contenu » apparaît en premier.", html`<span class="status active">Prise en charge</span>`)}
      ${setting("Lecteurs d’écran", "Libellés sur tous les boutons, annonces des confirmations et erreurs.", html`<span class="status active">Prise en charge</span>`)}
    </div>`);
    const tz = body.querySelector("#tz");
    tz.addEventListener("change", async () => {
      try {
        await savePrefs({ timezone: tz.value });
        toast("Fuseau horaire enregistré");
      } catch (e) {
        toastError(e);
      }
    });
    bindSegments(body, (k, v) => savePrefs({ [k]: v }));
    bindPrefToggles(body, { highContrast: "highContrast" });
  };
  var FAQ = [
    ["Comment payer ma commande ?", "Le paiement se fait via Wave. Après la commande, ouvrez-la dans « Mes commandes » et touchez « Payer via Wave ». Envoyez ensuite la preuve sur WhatsApp : la commande passe à « Payée » après vérification."],
    ["Quels sont les délais de livraison ?", "Avion Premium : 3 à 7 jours · Avion Économique : 10 à 30 jours · Bateau Premium : 30 à 45 jours · Bateau Économique : 45 à 60 jours."],
    ["Pourquoi l’Avion Économique est-il refusé ?", "Ce mode n’accepte pas les téléphones ni les ordinateurs. Choisissez un autre mode pour ces articles."],
    ["Puis-je annuler une commande ?", "Oui, tant qu’elle est en attente de paiement, depuis sa page. Ensuite, contactez le support."],
    ["Comment devenir vendeur ?", "Depuis Profil > Devenir vendeur. Un administrateur examine votre demande avant l’ouverture de votre boutique."],
    ["J’ai oublié mon mot de passe", "Utilisez « Mot de passe oublié » sur la page de connexion, ou contactez le support pour recevoir un lien sécurisé."]
  ];
  RENDER.help = async (body) => {
    const info = await loadInfo();
    const wa = info.supportWhatsapp ? String(info.supportWhatsapp).replace(/\D/g, "") : null;
    body.innerHTML = String(html`
    <h2>Questions fréquentes</h2>
    <div class="settings-group">${FAQ.map(([q, a]) => html`<details class="setting block"><summary class="title summary-toggle">${q}</summary><p class="sub mt-8 mb-0">${a}</p></details>`)}</div>
    <h2>Contacter le support</h2>
    <div class="settings-group">
      ${setting("WhatsApp", "Réponse rapide pendant les heures d’ouverture.", wa ? html`<a class="btn sm whatsapp" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent("Bonjour Azriel Paradise !")}">${ic("chat")} Écrire</a>` : unavailable("Non configuré"))}
      ${info.supportEmail ? setting("E-mail", info.supportEmail, html`<a class="btn sm" href="mailto:${info.supportEmail}">Écrire</a>`) : ""}
    </div>
    <h2>Signaler un problème</h2>
    <div id="reportBox"></div>
    <h2>Informations légales</h2>
    <div class="settings-group">
      ${setting("Conditions générales d’utilisation", "", html`<a class="btn sm" href="#/legal/terms">Lire</a>`)}
      ${setting("Politique de confidentialité", "", html`<a class="btn sm" href="#/legal/privacy">Lire</a>`)}
      ${setting("Version du site", `Azriel Paradise ${info.version || ""}`, "")}
    </div>`);
    const box = body.querySelector("#reportBox");
    if (!state.user) {
      box.innerHTML = String(html`<div class="settings-group">${setting("Connexion requise", "Connectez-vous pour envoyer un signalement et suivre sa résolution, ou écrivez-nous sur WhatsApp.", html`<a class="btn sm" href="#/login?next=%23%2Fsettings%2Fhelp">Se connecter</a>`)}</div>`);
      return;
    }
    const { reports } = await get("/api/account/reports");
    box.innerHTML = String(html`<form class="settings-group" id="repForm" novalidate><div class="setting block">
      <div class="field"><label for="repCat">Sujet</label><select id="repCat" name="category">
        <option value="bug">Problème technique</option><option value="order">Commande</option><option value="payment">Paiement</option><option value="account">Compte</option><option value="seller">Vendeur / produit</option><option value="other">Autre</option></select></div>
      <div class="field"><label for="repMsg">Description</label><textarea id="repMsg" name="message" minlength="10" maxlength="2000" required placeholder="Décrivez ce qui s’est passé…"></textarea></div>
      <button class="btn primary" type="submit">Envoyer le signalement</button></div></form>
    ${reports.length ? html`<div class="settings-group mt-10">${reports.map((r) => html`<div class="setting"><span class="status ${r.status}">${r.status === "open" ? "Ouvert" : "Traité"}</span><div class="grow"><div class="title">${r.message.slice(0, 80)}</div><div class="sub">${fmtDate(r.created_at)}${r.admin_note ? " · Réponse : " + r.admin_note : ""}</div></div></div>`)}</div>` : ""}`);
    const f = box.querySelector("#repForm");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(f.querySelector("[type=submit]"), async () => {
        clearErrors(f);
        try {
          const r = await post("/api/account/reports", { ...formData(f), page: location.hash.slice(0, 200) });
          toast(r.message);
          RENDER.help(body);
        } catch (err) {
          showErrors(f, err);
        }
      });
    });
  };

  // ../frontend/js/views/seller.js
  var STATUS = { active: "Publié", hidden: "Masqué", blocked: "Bloqué par l’administration", removed: "Retiré" };
  async function seller(view2, params, query) {
    setTitle("Espace vendeur");
    const u = state.user;
    if (!u) {
      go("#/login?next=%23%2Fseller");
      return;
    }
    if (!hasShop(u)) {
      go("#/settings/seller");
      return;
    }
    const tab = query.get("tab") || "dashboard";
    view2.innerHTML = String(html`${pageHead(u.shopName || "Espace vendeur", "#/account")}
    ${u.shopClosed ? html`<div class="form-error">Votre boutique est fermée temporairement : vos produits sont masqués. <a href="#/settings/seller">Rouvrir</a></div>` : ""}
    <div class="tabs" role="tablist" aria-label="Espace vendeur">
      ${[["dashboard", "Tableau de bord"], ["products", "Mes produits"], ["orders", "Commandes"]].map(([k, l]) => html`<button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`)}
      <a class="btn sm" href="#/settings/seller">${ic("settings")} Boutique</a>
    </div>
    <div id="tabBody"><div class="skeleton"></div></div>`);
    view2.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => go(`#/seller?tab=${b.dataset.tab}`)));
    const body = view2.querySelector("#tabBody");
    try {
      await TABS[tab](body);
    } catch (e) {
      body.innerHTML = String(emptyState({ iconName: "info", title: "Chargement impossible", text: e.message }));
    }
  }
  var TABS = {
    async dashboard(body) {
      const { stats } = await get("/api/seller/dashboard");
      body.innerHTML = String(html`<div class="stats">
      <div class="stat"><div class="v">${stats.active_products}</div><div class="k">Produits publiés</div></div>
      <div class="stat"><div class="v">${stats.out_of_stock}</div><div class="k">En rupture</div></div>
      <div class="stat"><div class="v">${stats.hidden_products}</div><div class="k">Masqués / bloqués</div></div>
      <div class="stat"><div class="v">${stats.orders}</div><div class="k">Commandes</div></div>
      <div class="stat"><div class="v">${fcfa(stats.revenue_paid)}</div><div class="k">Ventes payées</div></div>
    </div>
    <div class="row mt-16"><a class="btn primary" href="#/seller/product/new">${ic("plus")} Ajouter un produit</a><a class="btn" href="#/seller?tab=orders">Voir les commandes</a></div>`);
    },
    async products(body) {
      const { products } = await get("/api/seller/products");
      if (!products.length) {
        body.innerHTML = String(emptyState({ iconName: "box", title: "Aucun produit", text: "Publiez votre premier produit : il apparaîtra dans le catalogue.", action: html`<a class="btn primary" href="#/seller/product/new">${ic("plus")} Ajouter un produit</a>` }));
        return;
      }
      body.innerHTML = String(html`<div class="row mb-12"><a class="btn primary" href="#/seller/product/new">${ic("plus")} Ajouter un produit</a></div>
      <div class="list">${products.map((p) => html`<div class="line-item">
        ${safeImg2(p.image_url) ? html`<img src="${safeImg2(p.image_url)}" alt="" loading="lazy" decoding="async" width="72" height="72">` : html`<span class="ph"></span>`}
        <div class="grow"><div class="title">${p.title}</div><div class="small"><span class="price">${fcfa(p.price)}</span> · stock ${p.stock}</div><span class="status ${p.status}">${STATUS[p.status]}</span></div>
        <a class="btn sm" href="#/seller/product/${p.id}">${ic("edit")}<span class="sr-only">Modifier ${p.title}</span></a>
        <button class="remove-x" type="button" data-remove="${p.id}" aria-label="Retirer ${p.title} du catalogue">${ic("trash")}</button>
      </div>`)}</div>`);
      body.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", async () => {
        const ok = await confirmDialog({ title: "Retirer ce produit ?", message: "Il disparaîtra du catalogue. Les commandes passées restent consultables.", confirmLabel: "Retirer", danger: true });
        if (ok) busy(b, async () => {
          try {
            await del(`/api/seller/products/${b.dataset.remove}`);
            toast("Produit retiré");
            TABS.products(body);
          } catch (e) {
            toastError(e);
          }
        });
      }));
    },
    async orders(body) {
      const { orders: orders2 } = await get("/api/seller/orders");
      body.innerHTML = orders2.length ? String(html`<div class="stack">${orders2.map((o) => html`<div class="card">
        <div class="row"><strong>${o.reference}</strong><span class="status ${o.status}">${o.status_label}</span><span class="spacer"></span><span class="small muted">${fmtDate(o.created_at)}</span></div>
        ${o.items.map((i) => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
        <div class="summary-row"><span>Votre part</span><strong>${fcfa(o.seller_total)}</strong></div>
        ${o.customer_name ? html`<p class="small">Client : ${o.customer_name} · ${o.customer_phone}${o.delivery_address ? " · " + o.delivery_address : ""}</p>` : html`<p class="small muted">Coordonnées du client visibles après confirmation du paiement.</p>`}
      </div>`)}</div>`) : String(emptyState({ iconName: "box", title: "Aucune commande", text: "Les commandes contenant vos produits apparaîtront ici." }));
    }
  };
  async function sellerProduct(view2, { id }) {
    if (!hasShop(state.user)) {
      go("#/seller");
      return;
    }
    const isNew = id === "new";
    const cats = await loadCategories();
    let p = { subcategory: "ordinary", stock: 1, status: "active" };
    if (!isNew) {
      const { products } = await get("/api/seller/products");
      p = products.find((x) => String(x.id) === String(id));
      if (!p) {
        view2.innerHTML = String(html`${pageHead("Produit", "#/seller?tab=products")}${emptyState({ iconName: "box", title: "Produit introuvable", text: "Ce produit n’existe pas ou ne vous appartient pas." })}`);
        return;
      }
    }
    setTitle(isNew ? "Nouveau produit" : p.title);
    view2.innerHTML = String(html`${pageHead(isNew ? "Nouveau produit" : "Modifier le produit", "#/seller?tab=products")}
    <div class="split">
      <form class="card" id="pForm" novalidate>
        ${p.status === "blocked" ? html`<div class="form-error">Ce produit a été bloqué par l’administration et n’est pas visible.</div>` : ""}
        <div class="field"><label for="title">Titre</label><input id="title" name="title" required minlength="3" maxlength="120" value="${p.title || ""}"></div>
        <div class="form-grid two">
          <div class="field"><label for="category">Catégorie</label><select id="category" name="category" required>${cats.map((c) => html`<option value="${c.slug}" ${p.category === c.slug ? raw("selected") : ""}>${c.name}</option>`)}</select></div>
          <div class="field"><label for="subcategory">Type (calcul de la livraison)</label><select id="subcategory" name="subcategory">
            ${[["ordinary", "Objet ordinaire"], ["phone", "Téléphone"], ["computer", "Ordinateur / tablette"], ["restricted", "Article sensible (montre, audio…)"]].map(([v, l]) => html`<option value="${v}" ${p.subcategory === v ? raw("selected") : ""}>${l}</option>`)}</select></div>
          <div class="field"><label for="brand">Marque</label><input id="brand" name="brand" maxlength="60" value="${p.brand || ""}"></div>
          <div class="field"><label for="price">Prix (FCFA)</label><input id="price" name="price" type="number" inputmode="numeric" min="100" required value="${p.price || ""}"></div>
          <div class="field"><label for="old_price">Ancien prix (promotion, facultatif)</label><input id="old_price" name="old_price" type="number" inputmode="numeric" min="100" value="${p.old_price || ""}"></div>
          <div class="field"><label for="stock">Stock disponible</label><input id="stock" name="stock" type="number" inputmode="numeric" min="0" required value="${p.stock ?? 0}"></div>
        </div>
        <div class="field"><label for="description">Description</label><textarea id="description" name="description" maxlength="4000">${p.description || ""}</textarea></div>
        <fieldset class="panel mb-14"><legend class="small muted">Poids et dimensions (frais de livraison)</legend>
          <div class="form-grid two">
            <div class="field"><label for="weight">Poids (kg)</label><input id="weight" name="weight" type="number" step="0.01" min="0" value="${p.weight || ""}"></div>
            <div class="field"><label for="length">Longueur (cm)</label><input id="length" name="length" type="number" step="0.1" min="0" value="${p.length || ""}"></div>
            <div class="field"><label for="width">Largeur (cm)</label><input id="width" name="width" type="number" step="0.1" min="0" value="${p.width || ""}"></div>
            <div class="field"><label for="height">Hauteur (cm)</label><input id="height" name="height" type="number" step="0.1" min="0" value="${p.height || ""}"></div>
          </div></fieldset>
        <label class="row mb-14"><input type="checkbox" name="published" ${p.status === "active" ? raw("checked") : ""} ${p.status === "blocked" ? raw("disabled") : ""}> Publié dans le catalogue</label>
        <button class="btn primary block" type="submit">${isNew ? "Créer le produit" : "Enregistrer"}</button>
      </form>
      <div class="card sticky">
        <h2 class="section-title mt-0">Photos</h2>
        ${isNew ? html`<p class="muted small">Enregistrez d’abord le produit pour ajouter des photos.</p>` : html`
          <div class="grid" id="imgs">${(p.images || []).map((img) => html`<div class="product-card"><div class="thumb"><img src="${safeImg2(img.url)}" alt="" loading="lazy" decoding="async" width="400" height="400"></div>
            ${img.id ? html`<button class="fav-btn" type="button" data-img="${img.id}" aria-label="Supprimer cette photo">${ic("x")}</button>` : ""}</div>`)}</div>
          <label class="btn block mt-12" for="imgFile">${ic("camera")} Ajouter des photos</label>
          <input id="imgFile" type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only">
          <p class="hint">JPEG, PNG ou WebP · 5 Mo maximum par photo · 8 photos par produit. La première photo est l’image principale.</p>`}
      </div>
    </div>`);
    const form = view2.querySelector("#pForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form.querySelector("[type=submit]"), async () => {
        clearErrors(form);
        const d = formData(form);
        const body = {
          title: d.title,
          category: d.category,
          subcategory: d.subcategory,
          brand: d.brand || void 0,
          price: Number(d.price),
          stock: Number(d.stock),
          description: d.description || void 0,
          old_price: d.old_price ? Number(d.old_price) : void 0,
          weight: d.weight ? Number(d.weight) : 0,
          length: d.length ? Number(d.length) : 0,
          width: d.width ? Number(d.width) : 0,
          height: d.height ? Number(d.height) : 0
        };
        if (p.status !== "blocked") body.status = d.published ? "active" : "hidden";
        try {
          const r = isNew ? await post("/api/seller/products", body) : await patch(`/api/seller/products/${p.id}`, body);
          toast(isNew ? "Produit créé" : "Produit enregistré");
          if (isNew) go(`#/seller/product/${r.product.id}`);
        } catch (err) {
          showErrors(form, err);
        }
      });
    });
    const file = view2.querySelector("#imgFile");
    if (file) file.addEventListener("change", async () => {
      if (!file.files.length) return;
      const fd = new FormData();
      [...file.files].slice(0, 5).forEach((f) => fd.append("images", f));
      try {
        await post(`/api/seller/products/${p.id}/images`, fd);
        toast("Photos ajoutées");
        sellerProduct(view2, { id });
      } catch (e) {
        toastError(e);
      }
    });
    view2.querySelectorAll("[data-img]").forEach((b) => b.addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Supprimer cette photo ?", message: "Elle sera retirée de la fiche produit.", confirmLabel: "Supprimer", danger: true });
      if (ok) {
        try {
          await del(`/api/seller/products/${p.id}/images/${b.dataset.img}`);
          toast("Photo supprimée");
          sellerProduct(view2, { id });
        } catch (e) {
          toastError(e);
        }
      }
    }));
  }

  // ../frontend/js/views/admin.js
  var ROLE = { buyer: "Acheteur", seller: "Vendeur", admin: "Administrateur" };
  var USTATUS = { active: "Actif", suspended: "Suspendu", banned: "Banni" };
  var SELLER = { none: "—", pending: "Demande en attente", approved: "Approuvé", rejected: "Refusé", revoked: "Retiré" };
  var PSTATUS = { active: "Publié", hidden: "Masqué", blocked: "Bloqué", removed: "Retiré" };
  var OSTATUS = { pending_payment: "En attente de paiement", paid: "Payée", processing: "En préparation", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" };
  var NEXT = { paid: ["processing", "cancelled"], processing: ["shipped", "cancelled"], shipped: ["delivered"], pending_payment: ["cancelled"] };
  var TABS2 = [["overview", "Vue d’ensemble"], ["users", "Utilisateurs"], ["products", "Produits"], ["messages", "Messages"], ["orders", "Commandes"], ["categories", "Catégories"], ["reports", "Signalements"], ["payments", "Paiements"], ["logs", "Journal"]];
  async function admin(view2, params, query) {
    setTitle("Administration");
    if (!state.user) {
      go("#/login?next=%23%2Fadmin");
      return;
    }
    if (state.user.role !== "admin") {
      view2.innerHTML = String(html`${pageHead("Administration", "#/")}${emptyState({ iconName: "lock", title: "Accès réservé", text: "Cet espace est réservé aux administrateurs." })}`);
      return;
    }
    const tab = TABS2.some(([k]) => k === query.get("tab")) ? query.get("tab") : "overview";
    view2.innerHTML = String(html`${pageHead("Administration", "#/account")}
    <div class="tabs" role="tablist" aria-label="Administration">${TABS2.map(([k, l]) => html`<button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${l}</button>`)}</div>
    <div id="tabBody"><div class="skeleton"></div></div>`);
    view2.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => go(`#/admin?tab=${b.dataset.tab}`)));
    const active = view2.querySelector('[aria-selected="true"]');
    if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
    const body = view2.querySelector("#tabBody");
    try {
      await RENDER2[tab](body, query);
    } catch (e) {
      body.innerHTML = String(emptyState({ iconName: "info", title: "Chargement impossible", text: e.message }));
    }
  }
  var RENDER2 = {};
  RENDER2.messages = async (body, query) => {
    const kind = query.get("kind") === "shop" ? "shop" : "support";
    const open = query.get("c");
    body.innerHTML = String(html`<div class="segmented mt-8" role="group" aria-label="Type de conversation">
      <button type="button" data-kind="support" aria-pressed="${kind === "support"}">Support (écrits à l’équipe)</button>
      <button type="button" data-kind="shop" aria-pressed="${kind === "shop"}">Acheteurs ↔ vendeurs</button>
    </div>
    <p class="small muted">${kind === "support" ? "Les messages que les acheteurs et vendeurs envoient à l’équipe. Tous les administrateurs les voient et peuvent répondre." : "Lecture seule, pour vérifier les échanges en cas de signalement. Pour intervenir, écrivez à l’utilisateur depuis sa fiche."}</p>
    <div id="convList"><div class="skeleton"></div></div>`);
    body.querySelectorAll("[data-kind]").forEach((b) => b.addEventListener("click", () => go(`#/admin?tab=messages&kind=${b.dataset.kind}`)));
    const { conversations } = await get(`/api/admin/conversations?kind=${kind}`);
    const box = body.querySelector("#convList");
    box.innerHTML = conversations.length ? String(html`<div class="list">${conversations.map((c) => html`<button class="list-row" type="button" data-conv="${c.id}">
      <span class="lead">${ic(c.kind === "support" ? "help" : "chat")}</span>
      <span class="grow"><span class="title">${c.kind === "support" ? html`${c.buyer.username} <span class="small muted">(${ROLE[c.buyer.role]})</span>` : html`${c.buyer.username} → ${c.seller.shopName || c.seller.username}`}${c.unread ? html` <span class="status open">${c.unread} nouveau(x)</span>` : ""}</span>
        <span class="sub sub-line">${(c.lastMessage || "").slice(0, 100)}</span><span class="sub sub-line">${fmtDate(c.lastMessageAt)} · ${c.total} message(s)</span></span>
      <span class="chev">${ic("chev")}</span></button>`)}</div>`) : String(emptyState({ iconName: "chat", title: "Aucune conversation", text: kind === "support" ? "Aucun utilisateur n’a encore écrit à l’équipe." : "Aucun échange entre acheteurs et vendeurs pour le moment." }));
    box.querySelectorAll("[data-conv]").forEach((b) => b.addEventListener("click", () => openConversation(Number(b.dataset.conv))));
    if (open) openConversation(Number(open));
  };
  async function openConversation(id) {
    let r;
    try {
      r = await get(`/api/admin/conversations/${id}`);
    } catch (e) {
      toastError(e);
      return;
    }
    const c = r.conversation;
    const title = c.kind === "support" ? `Support – ${c.other.name}` : `${c.participants.buyer.username} → ${c.participants.seller.shopName || c.participants.seller.username}`;
    const m = openModal(html`<h2>${title}</h2>
    <div class="chat chat-modal">${r.messages.map((msg) => bubble(msg, true))}</div>
    ${c.kind === "support" ? html`<form class="chat-form" novalidate>
        <label class="sr-only" for="admReply">Réponse</label>
        <textarea id="admReply" class="input" maxlength="2000" rows="2" placeholder="Répondre au nom de l’équipe…" required></textarea>
        <button class="btn primary" type="submit">${ic("chat")} Envoyer</button>
      </form>` : html`<p class="small muted">Lecture seule.</p>`}
    <div class="modal-actions"><button type="button" class="btn" data-close>Fermer</button></div>`, { label: title });
    const chat = m.el.querySelector(".chat");
    chat.lastElementChild?.scrollIntoView({ block: "end" });
    const form = m.el.querySelector("form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("textarea");
      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const { message } = await post(`/api/admin/conversations/${id}`, { body: text });
          chat.insertAdjacentHTML("beforeend", String(bubble({ mine: true, team: true, author: "Vous (équipe)", body: message.body, createdAt: message.created_at }, true)));
          input.value = "";
          chat.lastElementChild.scrollIntoView({ block: "end" });
        } catch (err) {
          toastError(err);
        }
      });
    });
  }
  function writeToUser(u) {
    const m = openModal(html`<h2>Écrire à ${u.username}</h2>
    <p class="muted small">Le message arrive dans sa messagerie, signé « Équipe Azriel Paradise ». Il pourra vous répondre au même endroit.</p>
    <form class="stack" novalidate>
      <div class="field"><label for="wuBody">Message</label><textarea id="wuBody" maxlength="2000" required></textarea></div>
      <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button type="submit" class="btn primary">${ic("chat")} Envoyer</button></div>
    </form>`, { label: `Écrire à ${u.username}` });
    const form = m.el.querySelector("form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = form.querySelector("textarea").value.trim();
      if (!text) {
        form.querySelector("textarea").focus();
        return;
      }
      busy(form.querySelector("[type=submit]"), async () => {
        try {
          const r = await post(`/api/admin/users/${u.id}/message`, { body: text });
          m.close();
          toast("Message envoyé");
          go(`#/admin?tab=messages&kind=support&c=${r.conversationId}`);
        } catch (err) {
          toastError(err);
        }
      });
    });
  }
  RENDER2.overview = async (body) => {
    const s = await get("/api/admin/stats");
    const stat = (v, k, href) => html`<a class="stat plain-link" href="${href}"><div class="v">${v ?? 0}</div><div class="k">${k}</div></a>`;
    body.innerHTML = String(html`
    <h2 class="section-title">Comptes</h2>
    <div class="stats">${stat(s.users.total, "Utilisateurs", "#/admin?tab=users")}${stat(s.users.buyers, "Acheteurs", "#/admin?tab=users&role=buyer")}${stat(s.users.sellers, "Vendeurs", "#/admin?tab=users&role=seller")}
      ${stat(s.users.pending_sellers, "Demandes vendeur", "#/admin?tab=users&sellerStatus=pending")}${stat(s.users.suspended, "Suspendus", "#/admin?tab=users&status=suspended")}${stat(s.users.banned, "Bannis", "#/admin?tab=users&status=banned")}
      ${stat(s.users.new_7d, "Inscrits (7 jours)", "#/admin?tab=users")}${stat(s.users.open_reports, "Signalements ouverts", "#/admin?tab=reports")}</div>
    <h2 class="section-title">Ventes</h2>
    <div class="stats">${stat(fcfa(s.orders.revenue), "Chiffre d’affaires payé", "#/admin?tab=orders")}${stat(fcfa(s.orders.revenue_30d), "Payé (30 jours)", "#/admin?tab=orders")}
      ${stat(s.orders.pending_payment, "En attente de paiement", "#/admin?tab=orders&status=pending_payment")}${stat(s.orders.paid, "À préparer", "#/admin?tab=orders&status=paid")}
      ${stat(s.orders.shipped, "Expédiées", "#/admin?tab=orders&status=shipped")}${stat(s.orders.delivered, "Livrées", "#/admin?tab=orders&status=delivered")}</div>
    <h2 class="section-title">Catalogue</h2>
    <div class="stats">${stat(s.products.active, "Publiés", "#/admin?tab=products&status=active")}${stat(s.products.out_of_stock, "En rupture", "#/admin?tab=products")}${stat(s.products.hidden, "Masqués", "#/admin?tab=products&status=hidden")}${stat(s.products.blocked, "Bloqués", "#/admin?tab=products&status=blocked")}</div>
    <div class="split mt-16">
      <div><h2 class="section-title">Dernières commandes</h2>${ordersTable(s.recentOrders)}</div>
      <div><h2 class="section-title">Recherches fréquentes</h2><div class="list">${s.topSearches.length ? s.topSearches.map((t) => html`<div class="list-row"><span class="grow">${t.query}</span><span class="status">${t.occurrences}</span></div>`) : html`<div class="list-row muted">Aucune recherche enregistrée</div>`}</div></div>
    </div>`);
    bindOrderRows(body);
  };
  RENDER2.users = async (body, query) => {
    const f = { q: query.get("q") || "", role: query.get("role") || "", status: query.get("status") || "", sellerStatus: query.get("sellerStatus") || "" };
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    const r = await get("/api/admin/users" + (qs ? "?" + qs : ""));
    body.innerHTML = String(html`
    <form class="toolbar" id="uFilter" role="search">
      <label class="sr-only" for="uq">Rechercher</label><input class="input" id="uq" name="q" type="search" placeholder="Nom, identifiant, e-mail, téléphone" value="${f.q}">
      <select class="input" name="role" aria-label="Rôle"><option value="">Tous les rôles</option>${Object.entries(ROLE).map(([k, l]) => html`<option value="${k}" ${f.role === k ? raw("selected") : ""}>${l}</option>`)}</select>
      <select class="input" name="status" aria-label="Statut"><option value="">Tous les statuts</option>${Object.entries(USTATUS).map(([k, l]) => html`<option value="${k}" ${f.status === k ? raw("selected") : ""}>${l}</option>`)}</select>
      <select class="input" name="sellerStatus" aria-label="Statut vendeur"><option value="">Statut vendeur</option>${Object.entries(SELLER).filter(([k]) => k !== "none").map(([k, l]) => html`<option value="${k}" ${f.sellerStatus === k ? raw("selected") : ""}>${l}</option>`)}</select>
      <button class="btn primary" type="submit">${ic("search")} Filtrer</button>
    </form>
    <p class="small muted">${r.total} utilisateur(s)</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Utilisateur</th><th>Rôle</th><th>Statut</th><th>Vendeur</th><th>Commandes</th><th>Inscription</th></tr></thead><tbody>
      ${r.users.map((u) => html`<tr class="clickable" data-user="${u.id}" tabindex="0"><td><strong>${u.username}</strong><div class="small muted">${u.email || ""}${u.name ? " · " + u.name : ""}</div></td>
        <td>${ROLE[u.role]}</td><td><span class="status ${u.status}">${USTATUS[u.status]}</span></td><td>${u.sellerStatus !== "none" ? html`<span class="status ${u.sellerStatus}">${SELLER[u.sellerStatus]}</span>` : "—"}</td>
        <td>${u.orderCount}</td><td class="small">${fmtDate(u.createdAt, { time: false })}</td></tr>`)}
    </tbody></table></div>`);
    body.querySelector("#uFilter").addEventListener("submit", (e) => {
      e.preventDefault();
      const d = formData(e.currentTarget);
      const p = new URLSearchParams({ tab: "users", ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) });
      go("#/admin?" + p.toString());
    });
    body.querySelectorAll("[data-user]").forEach((tr) => {
      const open = () => userModal(tr.dataset.user, () => RENDER2.users(body, query));
      tr.addEventListener("click", open);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter") open();
      });
    });
  };
  async function userModal(id, refresh) {
    let d;
    try {
      d = await get(`/api/admin/users/${id}`);
    } catch (e) {
      toastError(e);
      return;
    }
    const u = d.user;
    const self = u.id === state.user.id;
    const protectedAcc = u.role === "admin";
    const m = openModal(html`
    <div class="row"><h2 class="grow-1">${u.username}</h2><button class="remove-x" type="button" data-close aria-label="Fermer">${ic("x")}</button></div>
    <p class="small muted">${u.name || ""} · ${u.email || "sans e-mail"} · ${u.phone || "sans téléphone"}</p>
    <div class="row"><span class="status">${ROLE[u.role]}</span><span class="status ${u.status}">${USTATUS[u.status]}</span>${u.sellerStatus !== "none" ? html`<span class="status ${u.sellerStatus}">Vendeur : ${SELLER[u.sellerStatus]}</span>` : ""}${u.shopVerified ? html`<span class="badge verified">Certifié</span>` : ""}</div>
    ${u.statusReason ? html`<p class="small">Motif : ${u.statusReason}${u.suspendedUntil ? " · jusqu’au " + fmtDate(u.suspendedUntil) : ""}</p>` : ""}
    ${u.shopName ? html`<p class="small">Boutique : <strong>${u.shopName}</strong>${u.shopDescription ? " – " + u.shopDescription : ""}</p>` : ""}
    <div class="stats my-12">
      <div class="stat"><div class="v">${d.activity.orders}</div><div class="k">Commandes</div></div>
      <div class="stat"><div class="v">${fcfa(d.activity.spent)}</div><div class="k">Dépensé</div></div>
      <div class="stat"><div class="v">${d.activity.products}</div><div class="k">Produits</div></div>
      <div class="stat"><div class="v">${d.activity.active_sessions}</div><div class="k">Sessions</div></div>
    </div>
    <p class="small muted">Inscrit le ${fmtDate(u.createdAt)} · dernière connexion ${u.lastLoginAt ? fmtDate(u.lastLoginAt) : "jamais"}</p>
    ${protectedAcc || self ? html`<p class="panel small">Les comptes administrateurs ne sont pas modifiables depuis l’interface (script <code>create-admin</code>).</p>` : html`
      <h3 class="section-title">Actions</h3>
      <div class="row">
        ${u.sellerStatus === "pending" ? html`<button class="btn sm success" data-act="seller-approve">Approuver le vendeur</button><button class="btn sm" data-act="seller-reject">Refuser</button>` : ""}
        ${["rejected", "revoked"].includes(u.sellerStatus) ? html`<button class="btn sm" data-act="seller-approve">Rétablir vendeur</button>` : ""}
        ${u.role === "seller" ? html`<button class="btn sm ${u.shopVerified ? "" : "success"}" data-act="${u.shopVerified ? "unverify" : "verify"}">${u.shopVerified ? "Retirer la certification" : "Certifier le vendeur"}</button><button class="btn sm danger" data-act="seller-revoke">Retirer les droits vendeur</button>` : ""}
        <button class="btn sm" data-act="message">${ic("chat")} Écrire</button>
        ${u.status !== "active" ? html`<button class="btn sm success" data-act="activate">Réactiver</button>` : ""}
        ${u.status === "active" ? html`<button class="btn sm" data-act="suspend">Suspendre</button>` : ""}
        ${u.status !== "banned" ? html`<button class="btn sm danger" data-act="ban">Bannir</button>` : ""}
        <button class="btn sm" data-act="reset">Lien de réinitialisation</button>
        <button class="btn sm danger" data-act="delete">${ic("trash")} Supprimer</button>
      </div>`}
    ${d.orders.length ? html`<h3 class="section-title">Commandes récentes</h3><div class="list">${d.orders.map((o) => html`<div class="list-row"><span class="grow">${o.reference}<span class="sub sub-line">${fmtDate(o.created_at)} · ${fcfa(o.total)}</span></span><span class="status ${o.status}">${OSTATUS[o.status]}</span></div>`)}</div>` : ""}
    ${d.logs.length ? html`<h3 class="section-title">Historique administratif</h3><div class="list">${d.logs.map((l) => html`<div class="list-row small"><span class="grow">${l.action}${l.details && l.details.reason ? " – " + l.details.reason : ""}</span><span class="muted">${l.admin_username || ""} · ${fmtDate(l.created_at)}</span></div>`)}</div>` : ""}
  `, { label: `Utilisateur ${u.username}` });
    m.el.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", async () => {
      const act = b.dataset.act;
      try {
        if (act === "message") {
          m.close();
          writeToUser(u);
          return;
        }
        if (act === "seller-approve") await patch(`/api/admin/users/${id}/seller`, { action: "approve" });
        else if (act === "verify" || act === "unverify") await patch(`/api/admin/users/${id}/verified`, { verified: act === "verify" });
        else if (act === "seller-reject" || act === "seller-revoke") {
          const c = await confirmDialog({ title: act === "seller-reject" ? "Refuser la demande vendeur ?" : "Retirer les droits vendeur ?", message: act === "seller-revoke" ? "Ses produits seront masqués du catalogue." : "L’utilisateur sera notifié.", withReason: true, confirmLabel: "Confirmer", danger: true });
          if (!c) return;
          await patch(`/api/admin/users/${id}/seller`, { action: act === "seller-reject" ? "reject" : "revoke", reason: c.reason });
        } else if (act === "activate") await patch(`/api/admin/users/${id}/status`, { status: "active" });
        else if (act === "suspend" || act === "ban") {
          const c = await confirmDialog({ title: act === "ban" ? `Bannir ${u.username} ?` : `Suspendre ${u.username} ?`, message: act === "ban" ? "Le compte sera déconnecté et ne pourra plus se connecter. Ses produits seront masqués." : "Le compte sera déconnecté immédiatement. La suspension dure 7 jours (modifiable en réactivant).", withReason: true, confirmLabel: act === "ban" ? "Bannir" : "Suspendre", danger: true });
          if (!c) return;
          await patch(`/api/admin/users/${id}/status`, act === "ban" ? { status: "banned", reason: c.reason } : { status: "suspended", reason: c.reason, days: 7 });
        } else if (act === "reset") {
          const r = await post(`/api/admin/users/${id}/reset-link`);
          m.close();
          const mm = openModal(html`<h2>Lien de réinitialisation</h2><p class="muted">Valable ${r.expiresInHours} h, utilisable une seule fois (lien Supabase). Transmettez-le uniquement à ${u.username} (WhatsApp, e-mail). Il ne sera plus affiché.</p>
          <div class="field"><label for="rl">Lien</label><input id="rl" readonly value="${r.resetUrl}"></div>
          <div class="modal-actions"><button class="btn" data-close>Fermer</button><button class="btn primary" type="button" id="copyRl">Copier</button></div>`, { label: "Lien de réinitialisation" });
          mm.el.querySelector("#copyRl").addEventListener("click", async () => {
            try {
              await navigator.clipboard.writeText(r.resetUrl);
              toast("Lien copié");
            } catch {
              mm.el.querySelector("#rl").select();
            }
          });
          return;
        } else if (act === "delete") {
          const c = await confirmDialog({ title: `Supprimer le compte ${u.username} ?`, message: "Les données personnelles seront effacées définitivement. Les commandes sont conservées de façon anonyme.", typeToConfirm: u.username, confirmLabel: "Supprimer définitivement", danger: true });
          if (!c) return;
          await del(`/api/admin/users/${id}`, { confirm: c.typed });
        }
        toast("Action enregistrée");
        m.close();
        refresh();
      } catch (e) {
        toastError(e);
      }
    }));
  }
  RENDER2.products = async (body, query) => {
    const status = query.get("status") || "";
    const q = query.get("q") || "";
    const r = await get(`/api/admin/products?limit=200${status ? "&status=" + status : ""}${q ? "&q=" + encodeURIComponent(q) : ""}`);
    body.innerHTML = String(html`
    <form class="toolbar" id="pFilter" role="search"><label class="sr-only" for="pq">Rechercher</label><input class="input" id="pq" name="q" type="search" placeholder="Titre ou marque" value="${q}">
      <select class="input" name="status" aria-label="Statut"><option value="">Tous</option>${Object.entries(PSTATUS).map(([k, l]) => html`<option value="${k}" ${status === k ? raw("selected") : ""}>${l}</option>`)}</select>
      <button class="btn" type="submit">Filtrer</button><button class="btn primary" type="button" id="newP">${ic("plus")} Produit plateforme</button></form>
    <p class="small muted">${r.total} produit(s)</p>
    <div class="table-wrap"><table class="data"><thead><tr><th>Produit</th><th>Vendeur</th><th>Prix</th><th>Stock</th><th>Statut</th><th>Actions</th></tr></thead><tbody>
    ${r.products.map((p) => html`<tr><td><div class="row nowrap">${safeImg2(p.image_url) ? html`<img src="${safeImg2(p.image_url)}" alt="" width="40" height="40" class="mini-thumb" loading="lazy" decoding="async">` : ""}<strong>${p.title}</strong></div></td>
      <td class="small">${p.seller ? p.seller.shopName : "Azriel Paradise"}</td><td>${fcfa(p.price)}</td><td>${p.stock}</td><td><span class="status ${p.status}">${PSTATUS[p.status]}</span></td>
      <td><div class="row nowrap">
        <button class="btn sm" data-edit="${p.id}" aria-label="Modifier ${p.title}">${ic("edit")}</button>
        ${p.status !== "active" && p.status !== "removed" ? html`<button class="btn sm" data-st="active" data-id="${p.id}">Publier</button>` : ""}
        ${p.status === "active" ? html`<button class="btn sm" data-st="hidden" data-id="${p.id}">Masquer</button>` : ""}
        ${p.status !== "blocked" && p.status !== "removed" ? html`<button class="btn sm danger" data-st="blocked" data-id="${p.id}">Bloquer</button>` : ""}
        <button class="btn sm danger" data-delp="${p.id}" aria-label="Supprimer ${p.title}">${ic("trash")}</button></div></td></tr>`)}
    </tbody></table></div>`);
    const refresh = () => RENDER2.products(body, query);
    body.querySelector("#pFilter").addEventListener("submit", (e) => {
      e.preventDefault();
      const d = formData(e.currentTarget);
      go("#/admin?" + new URLSearchParams({ tab: "products", ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) }));
    });
    const byId = new Map(r.products.map((p) => [String(p.id), p]));
    body.querySelector("#newP").addEventListener("click", () => productModal(null, refresh));
    body.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => productModal(byId.get(b.dataset.edit), refresh)));
    body.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", async () => {
      let reason;
      if (b.dataset.st === "blocked") {
        const c = await confirmDialog({ title: "Bloquer ce produit ?", message: "Il sera retiré du catalogue et le vendeur ne pourra pas le republier.", withReason: true, confirmLabel: "Bloquer", danger: true });
        if (!c) return;
        reason = c.reason;
      }
      busy(b, async () => {
        try {
          await patch(`/api/admin/products/${b.dataset.id}/status`, { status: b.dataset.st, reason });
          toast("Statut modifié");
          refresh();
        } catch (e) {
          toastError(e);
        }
      });
    }));
    body.querySelectorAll("[data-delp]").forEach((b) => b.addEventListener("click", async () => {
      const c = await confirmDialog({ title: "Supprimer ce produit ?", message: "Suppression définitive s’il n’a jamais été commandé ; sinon il est retiré du catalogue et conservé dans l’historique des commandes.", confirmLabel: "Supprimer", danger: true });
      if (c) busy(b, async () => {
        try {
          const r2 = await del(`/api/admin/products/${b.dataset.delp}`, { confirm: true });
          toast(r2.message);
          refresh();
        } catch (e) {
          toastError(e);
        }
      });
    }));
  };
  async function productModal(p, refresh) {
    const cats = await loadCategories();
    const isNew = !p;
    p = p || { subcategory: "ordinary", stock: 0 };
    const m = openModal(html`<h2>${isNew ? "Nouveau produit (plateforme)" : "Modifier le produit"}</h2><form novalidate>
    <div class="field"><label for="apTitle">Titre</label><input id="apTitle" name="title" required value="${p.title || ""}"></div>
    <div class="form-grid two">
      <div class="field"><label for="apCat">Catégorie</label><select id="apCat" name="category">${cats.map((c) => html`<option value="${c.slug}" ${p.category === c.slug ? raw("selected") : ""}>${c.name}</option>`)}</select></div>
      <div class="field"><label for="apSub">Type</label><select id="apSub" name="subcategory">${[["ordinary", "Ordinaire"], ["phone", "Téléphone"], ["computer", "Ordinateur"], ["restricted", "Sensible"]].map(([v, l]) => html`<option value="${v}" ${p.subcategory === v ? raw("selected") : ""}>${l}</option>`)}</select></div>
      <div class="field"><label for="apPrice">Prix (FCFA)</label><input id="apPrice" name="price" type="number" min="100" required value="${p.price || ""}"></div>
      <div class="field"><label for="apStock">Stock</label><input id="apStock" name="stock" type="number" min="0" required value="${p.stock ?? 0}"></div>
      <div class="field"><label for="apOld">Ancien prix</label><input id="apOld" name="old_price" type="number" min="100" value="${p.old_price || ""}"></div>
      <div class="field"><label for="apBrand">Marque</label><input id="apBrand" name="brand" value="${p.brand || ""}"></div>
    </div>
    <div class="field"><label for="apImg">URL de l’image</label><input id="apImg" name="image_url" type="url" value="${p.seller_id ? "" : p.image_url || ""}" ${p.seller_id ? raw('disabled placeholder="Photos gérées par le vendeur"') : ""}></div>
    <div class="field"><label for="apDesc">Description</label><textarea id="apDesc" name="description">${p.description || ""}</textarea></div>
    <div class="modal-actions"><button type="button" class="btn" data-close>Annuler</button><button class="btn primary" type="submit">Enregistrer</button></div></form>`, { label: "Produit" });
    const f = m.el.querySelector("form");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(f.querySelector("[type=submit]"), async () => {
        clearErrors(f);
        const d = formData(f);
        const b = { title: d.title, category: d.category, subcategory: d.subcategory, price: Number(d.price), stock: Number(d.stock), brand: d.brand || void 0, description: d.description || void 0, old_price: d.old_price ? Number(d.old_price) : void 0 };
        if (d.image_url) b.image_url = d.image_url;
        try {
          if (isNew) await post("/api/admin/products", b);
          else await patch(`/api/admin/products/${p.id}`, b);
          m.close();
          toast("Produit enregistré");
          refresh();
        } catch (err) {
          showErrors(f, err);
        }
      });
    });
  }
  function ordersTable(orders2) {
    if (!orders2.length) return html`<div class="list"><div class="list-row muted">Aucune commande</div></div>`;
    return html`<div class="table-wrap"><table class="data"><thead><tr><th>Référence</th><th>Client</th><th>Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>
    ${orders2.map((o) => html`<tr class="clickable" data-order="${o.id}" tabindex="0"><td><strong>${o.reference}</strong></td><td class="small">${o.customer_name}${o.username ? html`<div class="muted">@${o.username}</div>` : ""}</td>
      <td>${fcfa(o.total)}</td><td><span class="status ${o.status}">${OSTATUS[o.status]}</span></td><td class="small">${fmtDate(o.created_at)}</td></tr>`)}</tbody></table></div>`;
  }
  var ordersRefresh = () => {
  };
  function bindOrderRows(root) {
    root.querySelectorAll("[data-order]").forEach((tr) => {
      const open = () => orderModal(Number(tr.dataset.order));
      tr.addEventListener("click", open);
      tr.addEventListener("keydown", (e) => {
        if (e.key === "Enter") open();
      });
    });
  }
  RENDER2.orders = async (body, query) => {
    const status = query.get("status") || "";
    const q = query.get("q") || "";
    const r = await get(`/api/admin/orders?limit=200${status ? "&status=" + status : ""}${q ? "&q=" + encodeURIComponent(q) : ""}`);
    body.innerHTML = String(html`<form class="toolbar" id="oFilter" role="search"><label class="sr-only" for="oq">Rechercher</label><input class="input" id="oq" name="q" type="search" placeholder="Référence, client, téléphone" value="${q}">
    <select class="input" name="status" aria-label="Statut"><option value="">Tous les statuts</option>${Object.entries(OSTATUS).map(([k, l]) => html`<option value="${k}" ${status === k ? raw("selected") : ""}>${l}</option>`)}</select>
    <button class="btn" type="submit">Filtrer</button></form><p class="small muted">${r.total} commande(s)</p>${ordersTable(r.orders)}`);
    body.querySelector("#oFilter").addEventListener("submit", (e) => {
      e.preventDefault();
      const d = formData(e.currentTarget);
      go("#/admin?" + new URLSearchParams({ tab: "orders", ...Object.fromEntries(Object.entries(d).filter(([, v]) => v)) }));
    });
    ordersRefresh = () => RENDER2.orders(body, query);
    bindOrderRows(body);
  };
  async function orderModal(id) {
    let o;
    try {
      o = (await get(`/api/admin/orders/${id}`)).order;
    } catch (e) {
      toastError(e);
      return;
    }
    const next = NEXT[o.status] || [];
    const m = openModal(html`
    <div class="row"><h2 class="grow-1">${o.reference}</h2><button class="remove-x" type="button" data-close aria-label="Fermer">${ic("x")}</button></div>
    <div class="row"><span class="status ${o.status}">${OSTATUS[o.status]}</span><span class="status ${o.payment_status}">Paiement : ${o.payment_status}</span></div>
    <p class="small">${o.customer_name} · ${o.customer_phone}${o.delivery_address ? " · " + o.delivery_address : ""}${o.customer ? html`<br>Compte : @${o.customer.username}` : ""}</p>
    ${o.items.map((i) => html`<div class="summary-row small"><span>${i.title} × ${i.quantity}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`)}
    <div class="summary-row small"><span>Livraison (${o.delivery_mode})</span><span>${fcfa(o.shipping_fee)}</span></div>
    <div class="summary-row total"><span>Total</span><span>${fcfa(o.total)}</span></div>
    ${o.notes ? html`<p class="small">Remarque : ${o.notes}</p>` : ""}
    ${o.payments.length ? html`<h3 class="section-title">Paiements</h3>${o.payments.map((p) => html`<div class="summary-row small"><span>${p.provider}${p.provider_ref ? " · " + p.provider_ref : ""}</span><span class="status ${p.status}">${p.status}</span></div>`)}` : ""}
    <h3 class="section-title">Historique</h3><ol class="timeline">${o.history.map((h) => html`<li><strong>${OSTATUS[h.to_status]}</strong><div class="small muted">${fmtDate(h.created_at)} · ${h.source}${h.changed_by_username ? " (@" + h.changed_by_username + ")" : ""}${h.note ? " · " + h.note : ""}</div></li>`)}</ol>
    ${o.status === "pending_payment" ? html`<form class="panel" id="payForm"><p class="small"><strong>Paiement Wave manuel :</strong> vérifiez d’abord dans votre compte Wave Business que ${fcfa(o.total)} ont bien été reçus.</p>
      <div class="field"><label for="wref">Référence de la transaction Wave (recommandé)</label><input id="wref" name="reference" maxlength="100"></div>
      <button class="btn success block" type="submit">Confirmer le paiement reçu</button></form>` : ""}
    ${next.length ? html`<div class="modal-actions">${next.map((s) => html`<button class="btn ${s === "cancelled" ? "danger" : "primary"}" type="button" data-to="${s}">${s === "cancelled" ? "Annuler la commande" : "Passer à « " + OSTATUS[s] + " »"}</button>`)}</div>` : ""}
  `, { label: `Commande ${o.reference}` });
    const pf = m.el.querySelector("#payForm");
    if (pf) pf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const c = await confirmDialog({ title: "Confirmer le paiement ?", message: `Vous attestez avoir reçu ${fcfa(o.total)} sur Wave pour ${o.reference}. Action journalisée.`, confirmLabel: "Confirmer" });
      if (!c) return;
      try {
        await post(`/api/admin/orders/${id}/confirm-payment`, formData(pf));
        toast("Paiement confirmé");
        m.close();
        ordersRefresh();
      } catch (err) {
        toastError(err);
      }
    });
    m.el.querySelectorAll("[data-to]").forEach((b) => b.addEventListener("click", async () => {
      const to = b.dataset.to;
      let note;
      if (to === "cancelled") {
        const c = await confirmDialog({ title: "Annuler la commande ?", message: "Les articles seront remis en stock. Le client sera notifié.", withReason: true, reasonLabel: "Motif (communiqué au client)", confirmLabel: "Annuler la commande", danger: true });
        if (!c) return;
        note = c.reason;
      }
      busy(b, async () => {
        try {
          await patch(`/api/admin/orders/${id}/status`, { status: to, note });
          toast("Statut mis à jour");
          m.close();
          ordersRefresh();
        } catch (e) {
          toastError(e);
        }
      });
    }));
  }
  RENDER2.categories = async (body) => {
    const { categories } = await get("/api/admin/categories");
    body.innerHTML = String(html`<form class="toolbar" id="catForm" novalidate>
      <div class="field toolbar-field"><label class="sr-only" for="cName">Nom</label><input class="input" id="cName" name="name" placeholder="Nom (ex. Accessoires)" required></div>
      <div class="field toolbar-field"><label class="sr-only" for="cSlug">Identifiant</label><input class="input" id="cSlug" name="slug" placeholder="identifiant (ex. accessoires)" required pattern="[a-z0-9-]+"></div>
      <button class="btn primary" type="submit">${ic("plus")} Ajouter</button></form>
    <div class="list">${categories.map((c) => html`<div class="list-row"><span class="grow"><span class="title">${c.name}</span><span class="sub sub-line">${c.slug} · ${c.product_count} produit(s) publiés</span></span>
      <span class="status ${c.active ? "active" : "cancelled"}">${c.active ? "Active" : "Désactivée"}</span>
      <button class="btn sm" type="button" data-cat="${c.id}" data-active="${c.active}">${c.active ? "Désactiver" : "Activer"}</button></div>`)}</div>`);
    const f = body.querySelector("#catForm");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(f.querySelector("[type=submit]"), async () => {
        clearErrors(f);
        try {
          await post("/api/admin/categories", formData(f));
          state.categories = [];
          toast("Catégorie ajoutée");
          RENDER2.categories(body);
        } catch (err) {
          showErrors(f, err);
        }
      });
    });
    body.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => busy(b, async () => {
      try {
        await patch(`/api/admin/categories/${b.dataset.cat}`, { active: b.dataset.active !== "1" });
        state.categories = [];
        toast("Catégorie mise à jour");
        RENDER2.categories(body);
      } catch (e) {
        toastError(e);
      }
    })));
  };
  RENDER2.reports = async (body) => {
    const { reports } = await get("/api/admin/reports");
    const CAT = { bug: "Technique", order: "Commande", payment: "Paiement", account: "Compte", seller: "Vendeur", other: "Autre" };
    body.innerHTML = reports.length ? String(html`<div class="stack">${reports.map((r) => html`<div class="card">
      <div class="row"><span class="status ${r.status}">${r.status === "open" ? "Ouvert" : "Traité"}</span><strong>${CAT[r.category]}</strong><span class="spacer"></span><span class="small muted">@${r.username || "supprimé"} · ${fmtDate(r.created_at)}</span></div>
      <p>${r.message}</p>${r.page ? html`<p class="small muted">Page : ${r.page}</p>` : ""}${r.admin_note ? html`<p class="small">Réponse : ${r.admin_note}</p>` : ""}
      ${r.status === "open" ? html`<button class="btn sm success" type="button" data-resolve="${r.id}">Marquer comme traité</button>` : ""}</div>`)}</div>`) : String(emptyState({ iconName: "flag", title: "Aucun signalement", text: "Les problèmes signalés par les utilisateurs apparaîtront ici." }));
    body.querySelectorAll("[data-resolve]").forEach((b) => b.addEventListener("click", async () => {
      const c = await confirmDialog({ title: "Clore ce signalement ?", message: "L’utilisateur recevra une notification avec votre réponse.", withReason: true, reasonLabel: "Réponse", confirmLabel: "Clore" });
      if (c) {
        try {
          await patch(`/api/admin/reports/${b.dataset.resolve}`, { status: "resolved", note: c.reason });
          toast("Signalement traité");
          RENDER2.reports(body);
        } catch (e) {
          toastError(e);
        }
      }
    }));
  };
  RENDER2.payments = async (body) => {
    const { payments } = await get("/api/admin/payments");
    body.innerHTML = payments.length ? String(html`<div class="table-wrap"><table class="data"><thead><tr><th>Commande</th><th>Moyen</th><th>Référence</th><th>Montant</th><th>Statut</th><th>Confirmé par</th><th>Date</th></tr></thead><tbody>
    ${payments.map((p) => html`<tr><td>${p.reference}</td><td>${p.provider === "wave_manual" ? "Wave (manuel)" : "Wave (API)"}</td><td class="small">${p.provider_ref || "—"}</td><td>${fcfa(p.amount)}</td><td><span class="status ${p.status}">${p.status}</span></td><td class="small">${p.confirmed_by_username ? "@" + p.confirmed_by_username : p.provider === "wave" ? "Webhook Wave" : "—"}</td><td class="small">${fmtDate(p.updated_at)}</td></tr>`)}
    </tbody></table></div>`) : String(emptyState({ iconName: "card", title: "Aucun paiement", text: "Les paiements confirmés (webhook Wave ou confirmation manuelle) apparaîtront ici." }));
  };
  RENDER2.logs = async (body) => {
    const { logs } = await get("/api/admin/logs?limit=200");
    body.innerHTML = logs.length ? String(html`<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Administrateur</th><th>Action</th><th>Cible</th><th>Détails</th></tr></thead><tbody>
    ${logs.map((l) => html`<tr><td class="small">${fmtDate(l.created_at)}</td><td>@${l.admin_username || "—"}</td><td>${l.action}</td><td class="small">${l.target_type || ""} ${l.target_id || ""}</td><td class="small">${l.details ? Object.entries(l.details).filter(([, v]) => v !== null).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(", ") : v}`).join(" · ") : ""}</td></tr>`)}
    </tbody></table></div>`) : String(emptyState({ iconName: "file", title: "Journal vide", text: "Chaque action administrative sera tracée ici." }));
  };

  // ../frontend/js/views/legal.js
  var DRAFT = html`<p class="small muted">Document de base à faire valider par un professionnel du droit (mentions légales, identité de l’éditeur, droit applicable).</p>`;
  var CREDITS = [["MacBook Pro M4", "MacBook Pro (16-inch, M4 Pro, Silver).jpg", "AzureSaturn", "CC0"], ["iPhone 16 Pro Max", "IPhone 16 Pro Max Desert Titanium Rear.png", "Padgriffin", "CC BY 4.0"], ["iPhone 16 Pro", "IPhone 16 Pro series.jpg", "Jakub CA", "CC BY 4.0"], ["iPhone 16", "Back view of iPhone 16 Ultramarine.jpg", "メイド理世", "CC BY-SA 4.0"], ["iPhone 15 Pro Max", "IPhone Pro (Max).jpg", "Ka Kit Pang", "CC BY-SA 4.0"], ["iPhone 15 Pro", "Apple iPhone 15 Pro.jpg", "IPHONE 15", "CC BY-SA 4.0"], ["iPhone 15", "Back of iPhone 15.jpg", "ThePhotoGraphIc", "CC BY-SA 4.0"], ["AirPods Pro", "AirPods Pro (2nd generation).jpg", "Hajoon0102", "CC BY-SA 4.0"], ["AirPods Max", "Apple airpods max with case.jpg", "Arne Müseler", "CC BY-SA 3.0 DE"], ["iPad Pro", "M4 iPad Pro series - 1.jpg", "Kyu3a", "CC BY-SA 4.0"], ["Galaxy Book4", "Samsung Galaxy Book.jpg", "Ben Miller", "CC BY 2.0"]];
  function legal(view2, { page }) {
    if (page === "credits") {
      setTitle("Crédits photos");
      view2.innerHTML = String(html`${pageHead("Crédits photos", "#/about")}<div class="card narrow product-desc">
      <p>Photos de produits issues de Wikimedia Commons, sous licences libres, recadrées au format carré.</p>
      <ul>${CREDITS.map(([p, file, author, lic]) => html`<li><strong>${p}</strong> – <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, "_"))}" target="_blank" rel="noopener">${author}</a>, ${lic}</li>`)}</ul>
    </div>${footer()}`);
      return;
    }
    if (page === "privacy") {
      setTitle("Confidentialité");
      view2.innerHTML = String(html`${pageHead("Politique de confidentialité", "#/settings/privacy")}<div class="card narrow product-desc">${DRAFT}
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
    setTitle("Conditions d’utilisation");
    view2.innerHTML = String(html`${pageHead("Conditions générales d’utilisation", "#/settings/help")}<div class="card narrow product-desc">${DRAFT}
    <h2>Objet</h2><p>Azriel Paradise met en relation des acheteurs avec des produits proposés par la plateforme et par des vendeurs validés. La livraison est disponible en Côte d’Ivoire.</p>
    <h2>Compte</h2><p>Vous êtes responsable de la confidentialité de votre mot de passe. Un compte peut être suspendu ou banni en cas de fraude, d’abus ou de non-respect des présentes conditions.</p>
    <h2>Commandes et prix</h2><p>Les prix sont indiqués en FCFA. Le total (articles et frais de livraison selon le mode choisi) est calculé par nos serveurs au moment de la commande. Une commande est confirmée après vérification du paiement Wave. Elle peut être annulée tant qu’elle est en attente de paiement.</p>
    <h2>Livraison</h2><p>Délais indicatifs : Avion Premium 3–7 jours, Avion Économique 10–30 jours (sans téléphones ni ordinateurs), Bateau Premium 30–45 jours, Bateau Économique 45–60 jours.</p>
    <h2>Vendeurs</h2><p>Les boutiques sont ouvertes après validation par l’administration. Le vendeur garantit l’exactitude de ses annonces et le respect des lois applicables, notamment en matière de propriété intellectuelle et de contrefaçon. L’administration peut masquer ou bloquer une annonce.</p>
    <h2>Assistance</h2><p>Support via WhatsApp et via « Signaler un problème » dans Paramètres > Aide.</p>
  </div>${footer()}`);
  }

  // ../frontend/js/install.js
  var deferred = null;
  var standalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  var isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  function initInstall() {
    if (OFFLINE) return;
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
        });
      });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferred = e;
      showBanner();
    });
    window.addEventListener("appinstalled", () => {
      deferred = null;
      document.getElementById("installBanner")?.remove();
      toast("Azriel Paradise est installée sur votre appareil.");
    });
    if (isIos() && !standalone()) setTimeout(showBanner, 4e3);
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-install]")) {
        e.preventDefault();
        install();
      }
    });
  }
  function installButtonHtml() {
    if (OFFLINE || standalone()) return "";
    return `<button class="list-row" type="button" data-install>${icon("download")}<span class="grow title">Installer l’application</span></button>`;
  }
  async function install() {
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      if (outcome === "accepted") deferred = null;
      document.getElementById("installBanner")?.remove();
      return;
    }
    const ios = isIos();
    openModal(html`<h2>Installer Azriel Paradise</h2>
    ${ios ? html`<ol class="install-steps">
        <li>Touchez le bouton <strong>Partager</strong> (carré avec une flèche) en bas de Safari.</li>
        <li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li>
        <li>Touchez <strong>Ajouter</strong> : l’icône AP apparaît sur votre écran.</li></ol>` : html`<ol class="install-steps">
        <li>Ouvrez le menu du navigateur (⋮ en haut à droite, ou l’icône d’installation dans la barre d’adresse).</li>
        <li>Choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</li>
        <li>Confirmez : l’icône AP apparaît sur votre téléphone ou votre ordinateur.</li></ol>`}
    <div class="modal-actions"><button type="button" class="btn primary" data-close>Compris</button></div>`, { label: "Installer l’application" });
  }
  function showBanner() {
    if (standalone() || document.getElementById("installBanner")) return;
    try {
      if (localStorage.getItem("ap_install_dismissed")) return;
    } catch {
    }
    const b = document.createElement("div");
    b.id = "installBanner";
    b.className = "install-banner";
    b.setAttribute("role", "region");
    b.setAttribute("aria-label", "Installer l’application");
    b.innerHTML = `<span class="install-logo" aria-hidden="true">AP</span>
    <span class="grow"><strong>Azriel Paradise</strong><span class="small muted">Installez l’application sur votre appareil</span></span>
    <button class="btn primary sm" type="button" data-install>Installer</button>
    <button class="remove-x" type="button" aria-label="Plus tard">${icon("x")}</button>`;
    b.querySelector(".remove-x").addEventListener("click", () => {
      b.remove();
      try {
        localStorage.setItem("ap_install_dismissed", "1");
      } catch {
      }
    });
    document.body.appendChild(b);
  }

  // ../frontend/js/app.js
  route("/", home, { navKey: "home" });
  route("/product/:id", product, { navKey: "home" });
  route("/search", search, { navKey: "home" });
  route("/about", about, { navKey: "home" });
  route("/favorites", favorites, { navKey: "favorites" });
  route("/cart", cart, { navKey: "cart" });
  route("/checkout", checkout, { navKey: "cart" });
  route("/orders", orders, { navKey: "account" });
  route("/orders/:id", orderDetail, { navKey: "account" });
  route("/notifications", notifications, { navKey: "account" });
  route("/login", login, { navKey: "account" });
  route("/register", register, { navKey: "account" });
  route("/forgot", forgot, { navKey: "account" });
  route("/reset/:token", reset, { navKey: "account" });
  route("/account", account, { navKey: "account" });
  route("/settings", settings, { navKey: "account" });
  route("/settings/:section", settings, { navKey: "account" });
  route("/help", () => {
    go("#/settings/help");
  }, { navKey: "account" });
  route("/seller", seller, { navKey: "account" });
  route("/seller/product/:id", sellerProduct, { navKey: "account" });
  route("/admin", admin, { navKey: "account" });
  route("/legal/:page", legal, { navKey: "account" });
  route("/vendeurs", sellersPage, { navKey: "home" });
  route("/boutique/:id", shopPage, { navKey: "home" });
  route("/messages", inbox, { navKey: "account" });
  route("/messages/:id", thread, { navKey: "account" });
  route("/contact", contactTeam, { navKey: "account" });
  route("/vendre", () => {
    go(hasShop(state.user) ? "#/seller/product/new" : state.user ? "#/settings/seller" : "#/login?next=%23%2Fvendre");
  }, { navKey: "sell" });
  var view = document.getElementById("view");
  var renderToken = 0;
  var loader = document.getElementById("pageLoader");
  var loaderTimer = null;
  function startLoading() {
    clearTimeout(loaderTimer);
    loader.classList.remove("done");
    loaderTimer = setTimeout(() => loader.classList.add("on"), 150);
  }
  function stopLoading() {
    clearTimeout(loaderTimer);
    if (!loader.classList.contains("on")) return;
    loader.classList.add("done");
    loaderTimer = setTimeout(() => loader.classList.remove("on", "done"), 350);
  }
  async function render2() {
    const { path, query } = parseHash();
    const r = match(path);
    closeMenu();
    document.querySelectorAll(".modal").forEach((m) => m.remove());
    document.body.style.overflow = "";
    const token = ++renderToken;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (r && a.dataset.nav === r.navKey) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (!r) {
      stopLoading();
      view.innerHTML = String(html`<div class="empty-state"><h2>Page introuvable</h2><p>Cette adresse n’existe pas.</p><a class="btn primary" href="#/">Retour à l’accueil</a></div>`);
      return;
    }
    view.classList.remove("view-enter");
    void view.offsetWidth;
    view.classList.add("view-enter");
    startLoading();
    try {
      await r.handler(view, r.params, query);
    } catch (e) {
      if (token !== renderToken) return;
      console.error(e);
      view.innerHTML = String(html`<div class="empty-state"><h2>Un problème est survenu</h2><p>${e.message || "Réessayez dans un instant."}</p><a class="btn primary" href="#/">Accueil</a></div>`);
    }
    if (token !== renderToken) return;
    stopLoading();
    hydrateIcons(view);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    if (rendered) view.focus({ preventScroll: true });
    rendered = true;
  }
  var rendered = false;
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || img.dataset.fallback) return;
    img.dataset.fallback = "1";
    const ph = document.createElement("span");
    ph.className = img.closest(".line-item") ? "ph img-fallback" : "img-fallback";
    ph.setAttribute("aria-hidden", "true");
    ph.innerHTML = icon("bag");
    img.replaceWith(ph);
  }, true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-back]");
    if (b) {
      e.preventDefault();
      back(b.dataset.back || "#/");
    }
  });
  function updateChrome() {
    const count = document.getElementById("cartCount");
    count.hidden = !state.cartCount;
    count.textContent = state.cartCount > 99 ? "99+" : String(state.cartCount);
    document.getElementById("cartNav").setAttribute("aria-label", state.cartCount ? `Panier (${state.cartCount} article${state.cartCount > 1 ? "s" : ""})` : "Panier");
    const nav = document.getElementById("profileNav");
    const iconBox = document.getElementById("profileNavIcon");
    const u = state.user;
    nav.setAttribute("aria-label", u ? `Profil de ${u.username}` : "Profil – se connecter");
    nav.querySelector(".lbl").textContent = u ? "Profil" : "Connexion";
    if (u) {
      const src = safeImg2(u.avatarUrl);
      iconBox.innerHTML = `<span class="avatar-mini">${src ? `<img src="${esc(src)}" alt="">` : esc(initials(u))}</span>`;
    } else {
      iconBox.innerHTML = icon("user");
    }
    document.getElementById("msgBtn").hidden = !u;
    document.getElementById("sellNav").hidden = !hasShop(u);
    const bell = document.getElementById("notifBtn");
    bell.hidden = !u;
    let dot = bell.querySelector(".dot-badge");
    if (state.unread) {
      if (!dot) {
        dot = document.createElement("span");
        dot.className = "dot-badge";
        bell.appendChild(dot);
      }
      dot.textContent = state.unread > 9 ? "9+" : String(state.unread);
      bell.setAttribute("aria-label", `Notifications (${state.unread} non lues)`);
    } else {
      if (dot) dot.remove();
      bell.setAttribute("aria-label", "Notifications");
    }
  }
  subscribe(updateChrome);
  var sheet = document.getElementById("menuSheet");
  var overlay = document.getElementById("overlay");
  var menuBtn = document.getElementById("menuBtn");
  async function openMenu() {
    const cats = await loadCategories();
    const wa = state.info && state.info.supportWhatsapp;
    document.getElementById("menuBody").innerHTML = String(html`<div class="list">
    <a class="list-row" href="#/">${raw(icon("home"))}<span class="grow title">Accueil</span></a>
    ${cats.map((c) => html`<a class="list-row" href="#/?cat=${c.slug}"><span class="grow title">${c.name}</span><span class="chev">${raw(icon("chev"))}</span></a>`)}
    <a class="list-row" href="#/?cat=promo"><span class="grow title">Promotions</span><span class="chev">${raw(icon("chev"))}</span></a>
    <a class="list-row" href="#/vendeurs">${raw(icon("store"))}<span class="grow title">Vendeurs et boutiques</span><span class="chev">${raw(icon("chev"))}</span></a>
    ${state.user ? html`<a class="list-row" href="#/messages">${raw(icon("chat"))}<span class="grow title">Messages</span></a>` : ""}
    ${raw(installButtonHtml())}
    <a class="list-row" href="#/about"><span class="grow title">À propos</span></a>
    <a class="list-row" href="#/settings/help"><span class="grow title">Aide et assistance</span></a>
    ${wa ? html`<a class="list-row" target="_blank" rel="noopener" href="https://wa.me/${String(wa).replace(/\D/g, "")}?text=${encodeURIComponent("Bonjour Azriel Paradise !")}"><span class="grow title">Contactez-nous sur WhatsApp</span></a>` : ""}
  </div>`);
    sheet.hidden = false;
    requestAnimationFrame(() => {
      sheet.classList.add("open");
      overlay.classList.add("open");
    });
    menuBtn.setAttribute("aria-expanded", "true");
    setTimeout(() => sheet.querySelector("[data-close-sheet]").focus(), 50);
  }
  function closeMenu() {
    if (sheet.hidden) return;
    sheet.classList.remove("open");
    overlay.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    setTimeout(() => {
      if (!sheet.classList.contains("open")) sheet.hidden = true;
    }, 350);
  }
  menuBtn.addEventListener("click", openMenu);
  overlay.addEventListener("click", closeMenu);
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-sheet]") || e.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
  var startY = null;
  sheet.addEventListener("touchstart", (e) => {
    if (sheet.querySelector(".sheet-body").scrollTop <= 0) startY = e.touches[0].clientY;
  }, { passive: true });
  sheet.addEventListener("touchmove", (e) => {
    if (startY === null) return;
    const dy = e.touches[0].clientY - startY;
    if (dy > 0) sheet.style.transform = window.innerWidth >= 720 ? `translate(-50%, ${dy}px)` : `translateY(${dy}px)`;
  }, { passive: true });
  sheet.addEventListener("touchend", (e) => {
    if (startY === null) return;
    const dy = e.changedTouches[0].clientY - startY;
    sheet.style.transform = "";
    startY = null;
    if (dy > 90) closeMenu();
  });
  onUnauthorized(() => {
    if (state.user) {
      clearSession();
      toast("Votre session a expiré. Reconnectez-vous.", "error");
    }
  });
  async function handleAuthRedirect() {
    const h = location.hash.replace(/^#\/?/, "");
    if (!/(^|&)(access_token|error_description)=/.test(h)) return;
    const p = new URLSearchParams(h);
    history.replaceState(null, "", location.pathname + location.search);
    if (p.get("error_description")) {
      toast(p.get("error_description").replace(/\+/g, " "), "error", 8e3);
      location.hash = "#/login";
      return;
    }
    const at = p.get("access_token");
    if (p.get("type") === "recovery") {
      location.hash = `#/reset/${encodeURIComponent(at)}`;
      return;
    }
    try {
      await post("/api/auth/session", { accessToken: at, refreshToken: p.get("refresh_token") || "" });
      toast("Adresse e-mail confirmée : vous êtes connecté.");
      location.hash = "#/account";
    } catch (e) {
      toast(e.message, "error", 8e3);
      location.hash = "#/login";
    }
  }
  async function start() {
    if (OFFLINE) {
      const b = document.createElement("div");
      b.className = "offline-banner";
      b.setAttribute("role", "note");
      b.innerHTML = `${icon("info")}<span><strong>Aperçu d’Azriel Paradise</strong> (fichier ouvert sans serveur) : catalogue, fiches produits, recherche, panier et réglages d’affichage fonctionnent. Comptes, commandes et administration sont disponibles sur la version en ligne.</span>`;
      document.body.insertBefore(b, document.getElementById("view"));
      document.body.classList.add("is-offline");
    }
    hydrateIcons(document);
    initPrefs();
    initInstall();
    const splash = document.getElementById("splash");
    const root = document.documentElement;
    const reduce = root.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches && root.dataset.motion !== "allow";
    let seen = false;
    try {
      seen = !!sessionStorage.getItem("ap_splash");
      sessionStorage.setItem("ap_splash", "1");
    } catch {
    }
    if (reduce || seen) splash.remove();
    else setTimeout(() => {
      splash.classList.add("hidden");
      setTimeout(() => splash.remove(), 800);
    }, 1200);
    await handleAuthRedirect();
    await Promise.all([loadSession(), loadInfo()]);
    initPrefs();
    updateChrome();
    window.addEventListener("hashchange", render2);
    await render2();
    refreshNotifications();
    setInterval(() => {
      if (state.user && document.visibilityState === "visible") refreshNotifications().catch(() => {
      });
    }, 12e4);
    document.addEventListener("visibilitychange", () => {
      if (state.user && document.visibilityState === "visible") refreshNotifications().catch(() => {
      });
    });
  }
  start();
})();
