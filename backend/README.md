> **Mise a jour (v2.0)** : ce document decrit le module d'intelligence artificielle
> d'origine (assistant, recherche, recommandations). Pour l'installation, les
> comptes, la securite, l'administration, les commandes et le deploiement,
> lisez le **README.md a la racine du projet**.
> Le parametre `phoneKey` mentionne plus bas n'existe plus : l'utilisateur est
> desormais identifie par sa session de connexion (cookie securise), et le
> dossier `ai/` se trouve a la racine du backend (et non dans `db/`).

# Azriel Paradise — Backend (architecture locale, sans API externe)

Backend Node.js + Express pour Azriel Paradise. 100% local par défaut :
aucune clé API, aucun service payant requis pour fonctionner. Conçu pour
évoluer vers une vraie IA (Ollama en local, ou une API externe) **sans
réécrire l'application**.

## Démarrage rapide

```bash
npm install
npm start
# -> Serveur sur http://localhost:3001
# -> Test santé : http://localhost:3001/api/health
```

Aucune configuration n'est requise pour démarrer : une base SQLite locale
(`db/asriel.sqlite`) est créée et peuplée automatiquement avec les 15
produits du catalogue au premier lancement.

Copiez `.env.example` en `.env` si vous voulez personnaliser le port, le
chemin de la base, ou préparer une future connexion Ollama/Postgres.

## Architecture

```
azriel-backend/
├── server.js                        Point d'entrée Express (routes, middlewares)
├── db/
│   ├── database.js                  ⚠️ SEUL point d'accès à la base (get/all/run/exec)
│   ├── schema.sql                   Schéma SQL (produits, users, conversations,
│   │                                 messages, recherches, favoris, préférences...)
│   └── repositories/                Une classe par entité métier
│       ├── productRepository.js
│       ├── userRepository.js
│       ├── conversationRepository.js
│       └── memoryRepository.js
├── ai/
│   ├── AIService.js                 ⚠️ Orchestrateur — SEUL fichier à modifier
│   │                                 pour changer de "cerveau" IA (voir plus bas)
│   ├── providers/
│   │   ├── AIProvider.js            Interface commune (contrat) à tous les providers
│   │   ├── RuleBasedProvider.js     Provider ACTIF par défaut : intentions,
│   │   │                            synonymes, tolérance aux fautes, contexte
│   │   └── OllamaProvider.js        Stub prêt à activer (voir "Évolution")
│   ├── nlu/                         Moteur de compréhension utilisé par RuleBasedProvider
│   │   ├── fuzzyMatch.js            Levenshtein + normalisation (accents, casse)
│   │   ├── synonyms.js              Dictionnaire de concepts/synonymes
│   │   ├── intents.js               Détection d'intentions (comparaison, budget,
│   │   │                            info produit, FAQ, commandes d'action...)
│   │   └── searchEngine.js          Recherche produit tolérante aux fautes
│   ├── sellerAssistant.js           Génération titre/description/mots-clés/hashtags
│   │                                 + conseil de prix basé sur le catalogue existant
│   ├── VisionService.js             Interface — reconnaissance d'image (NON implémentée)
│   └── ImageService.js              Interface — retouche/génération d'image (NON implémentée)
└── routes/                          Une route Express par domaine (voir "API" plus bas)
```

### Pourquoi cette organisation ?

- **`db/database.js` est le seul fichier qui connaît SQLite.** Tous les
  repositories passent par lui. Migrer vers PostgreSQL/Supabase = réécrire
  ce seul fichier (mêmes méthodes `get/all/run/exec`), sans toucher au reste.
- **`ai/AIService.js` est le seul fichier qui choisit le provider IA actif.**
  Les routes n'appellent que `AIService.chat(...)` ; elles ignorent tout du
  fonctionnement interne. Changer de provider = une ligne à modifier ici.
- **`ai/providers/AIProvider.js`** définit le contrat que tout provider doit
  respecter (`async reply({ userMessage, history, user, products })`). Ça
  garantit que `RuleBasedProvider` et un futur `OllamaProvider` (ou une API
  externe) sont interchangeables sans casser le reste de l'app.

## API disponible

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/health` | Vérifie que le serveur tourne |
| GET | `/api/products` | Liste tous les produits |
| GET | `/api/products/:category` | Produits d'une catégorie |
| GET | `/api/search?q=...` | Recherche tolérante aux fautes/synonymes, classée par pertinence |
| GET | `/api/search/suggest?q=...` | Suggestions en direct |
| POST | `/api/chat` | `{ conversationId, message, phoneKey? }` → réponse de l'assistant |
| GET | `/api/chat/conversations?phoneKey=...` | Liste les conversations d'un utilisateur (reprendre une conversation) |
| GET | `/api/chat/:convId` | Historique d'une conversation |
| GET/PUT | `/api/memory/preferences` | Préférences utilisateur (thème, notifs, langue...) |
| GET/POST/DELETE | `/api/memory/searches` | Historique de recherche persistant |
| GET/POST | `/api/memory/viewed` | Produits récemment consultés |
| GET/POST/DELETE | `/api/memory/favorites` | Favoris persistés côté backend |
| GET | `/api/recommendations/similar/:productTitle` | Produits similaires |
| GET | `/api/recommendations/popular` | Produits les plus consultés |
| GET | `/api/recommendations/new-arrivals` | Derniers produits ajoutés |
| GET | `/api/recommendations/recently-viewed` | Récemment consultés (utilisateur/session) |
| GET | `/api/recommendations/from-favorites?phoneKey=...` | Basées sur les favoris |
| GET | `/api/recommendations/from-searches` | Basées sur les recherches récentes |
| GET | `/api/recommendations/personalized` | Combinaison de tous les signaux |
| POST | `/api/seller/generate-listing` | `{ name, brand?, category?, condition?, price? }` → titre/description/mots-clés/hashtags/conseils |
| POST | `/api/seller/price-advice` | `{ category, brand? }` → prix suggéré basé sur le catalogue |
| GET | `/api/image/formats` | Formats de recadrage disponibles (Instagram, Facebook, TikTok...) |
| POST | `/api/image/resize` | Recadrage/redimensionnement réel (via `sharp`) |
| POST | `/api/image/adjust` | Luminosité/contraste/saturation réels (via `sharp`) |
| POST | `/api/vision/analyze` | ⚠️ Retourne honnêtement `implemented:false` (voir ci-dessous) |

## Ce qui est réellement fonctionnel aujourd'hui

- ✅ Assistant conversationnel local : salutations personnalisées (reconnaît
  l'utilisateur connecté par son nom), questions produit, comparaison de
  deux produits, conseil selon un budget, FAQ (livraison, paiement,
  compte...), petites notions tech générales, tolérance aux fautes de
  frappe, **vraie mémoire de contexte persistée en base** (le produit dont
  on parle est mémorisé et réutilisé pour les questions de suivi du type
  "et sa description complète ?"), **détection de l'intention vendeur**
  ("je veux vendre mon iPhone" bascule automatiquement le rôle du compte
  en 'seller' et adapte le ton des salutations suivantes), reformulation
  de dernier recours pour les formulations imprécises.
- ✅ Commandes d'action détectées dans le chat (`actions` dans la réponse) :
  changer de thème, vider l'historique/les favoris, ouvrir une section,
  lancer une recherche — à connecter au frontend pour les exécuter.
- ✅ Recherche produit tolérante aux fautes **et aux synonymes** ("téléphone"
  trouve les iPhone), **classement par pertinence** (titre exact > commence
  par > contient > catégorie/marque), multicritère (nom, catégorie, prix,
  marque, vendeur), répond en moins d'une milliseconde sur le catalogue
  actuel.
- ✅ Génération de fiche vendeur (titre, description, mots-clés, hashtags),
  conseil de prix basé sur le catalogue réel, **et conseils concrets pour
  améliorer une annonce** (marque manquante, description trop courte, prix
  incohérent avec le marché...) — **basés sur des templates et les données
  du catalogue**, pas sur une vraie IA générative.
- ✅ **Moteur de recommandations** (`ai/recommendationEngine.js`) : produits
  similaires, produits populaires (vraies données de consultation),
  nouveautés, récemment consultés, recommandations personnalisées,
  recommandations basées sur les favoris, recommandations basées sur les
  recherches récentes.
- ✅ **Favoris persistés côté backend** (table `favorites`), utilisés par le
  moteur de recommandations. Le frontend garde son propre système en
  localStorage — les deux coexistent sans conflit.
- ✅ Recadrage/ajustement d'image **mécanique** (via la librairie `sharp`) :
  formats réseaux sociaux, luminosité/contraste/saturation. Aucune IA
  utilisée ici, c'est du traitement d'image classique.
- ✅ Mémoire persistée en base (pas dans le navigateur) : conversations
  (avec titre auto-généré et liste "reprendre une conversation"),
  recherches, produits consultés, favoris, préférences, rôle acheteur/
  vendeur.

## Architecture des providers IA (mise à jour Prompt 2)

```
ai/providers/AIProvider.js            interface commune (contrat reply())
├─ RuleBasedProvider.js               ACTIF PAR DEFAUT - moteur a regles, 100% local
├─ LocalModelProvider.js              base commune pour un modele de langage LOCAL
│   └─ OllamaProvider.js              implementation concrete (Llama 3 / Qwen / Mistral)
└─ FutureAPIProvider.js               base commune pour une future API externe (OpenAI/Claude/Gemini)
```

`LocalModelProvider` centralise la construction du prompt (system prompt +
catalogue + historique + rôle utilisateur) pour que **tout** futur moteur
local (Ollama aujourd'hui, autre chose demain) n'ait qu'à l'envoyer à son
moteur et parser la réponse — sans dupliquer cette logique.

`FutureAPIProvider` documente le contrat pour une future API externe, avec
un rappel de sécurité explicite : **la clé API ne doit jamais être dans le
code**, seulement dans une variable d'environnement côté serveur, jamais
exposée au frontend.

## Ce qui n'est PAS implémenté (honnêteté totale)

- ❌ **Reconnaissance d'image** (objet, marque, modèle, défauts, état) —
  `POST /api/vision/analyze` répond clairement `{ implemented: false }`.
  Nécessite un vrai modèle de vision (Ollama avec un modèle multimodal comme
  `llava`, ou une API externe).
- ❌ **Suppression d'arrière-plan, upscaling, génération de visuels
  marketing** (bannières, affiches, posts réseaux sociaux) — nécessite un
  service de génération d'image (Stable Diffusion local, ou API externe).
- ❌ **Compréhension du langage naturel façon LLM** — le RuleBasedProvider
  reconnaît des motifs et synonymes bien plus large qu'un simple mot-clé,
  mais reste un système à règles, pas un modèle de langage.

Aucun de ces points n'est simulé par de fausses réponses : le code renvoie
des erreurs explicites (`implemented: false`) pour rester honnête plutôt que
de prétendre fonctionner.

## Évolution vers une vraie IA locale (Ollama)

1. Installer [Ollama](https://ollama.com) et télécharger un modèle :
   ```bash
   ollama pull llama3.1
   ```
2. Dans `ai/providers/OllamaProvider.js`, décommenter le bloc d'exemple
   (déjà écrit et prêt, avec le bon format d'appel à l'API Ollama).
3. Dans `ai/AIService.js`, remplacer `new RuleBasedProvider()` par
   `new OllamaProvider()` (voir le commentaire `SWAP POINT`).
4. Renseigner `OLLAMA_URL` et `OLLAMA_MODEL` dans `.env` si besoin.

Aucun autre fichier (routes, repositories, frontend) n'a besoin d'être
modifié : ils ne connaissent que le contrat `AIProvider`, pas son
implémentation.

## Évolution vers PostgreSQL / Supabase

Réécrire uniquement `db/database.js` en conservant les mêmes méthodes
exportées (`get`, `all`, `run`, `exec`). Adapter `db/schema.sql`
(`AUTOINCREMENT` → `SERIAL`, `datetime('now')` → `now()`). Aucun repository
n'a besoin d'être modifié.

## Lien avec le frontend existant

Le fichier HTML unique (`asriel-paradise.html`) reste 100% autonome et
fonctionnel sans ce backend (design, catalogue, panier, compte, favoris,
recherche, assistant — tout fonctionne déjà côté client avec localStorage).
Ce backend est une **couche additionnelle optionnelle** : il n'est pas
encore branché au frontend. Le brancher (remplacer les appels
`localStorage` par des appels `fetch` vers ces routes) est une prochaine
étape possible, à faire progressivement section par section pour ne rien
casser.

## Statut des tests effectués (Prompt 1 + Prompt 2)

Testé manuellement via `curl` sur chaque route : santé, produits, recherche
(avec fautes et synonymes, classement verifié), suggestions, chat
(salutation personnalisée, faute d'orthographe + produit, comparaison,
conseil budget, question hors-sujet, question de suivi avec mémoire de
contexte, intention vendeur avec changement de rôle persisté, reformulation
de dernier recours), historique et liste des conversations, favoris
(ajout/liste/suppression), les 7 types de recommandations, génération de
fiche vendeur avec conseils, conseil de prix, préférences, et réponse
honnête de `/api/vision/analyze`.

**Bugs trouvés et corrigés pendant les tests (Prompt 2) :**
- Le contexte produit d'une conversation n'était jamais réellement lu (mauvais
  nom de colonne SQL `product_title` vs JS `productTitle`) : les questions de
  suivi ("et sa description complète ?") tombaient dans le vide malgré une
  base qui stockait pourtant la bonne information.
- La détection de concepts FAQ était trop tolérante aux fautes de frappe : le
  mot "complete" était fuzzy-matché à tort avec "compte" (distance de 2),
  envoyant une réponse totalement hors-sujet. Un seuil de tolérance plus
  strict a été introduit spécifiquement pour la détection de concepts.
- Le déclencheur générique de commande de recherche ("je veux ...") capturait
  aussi "je veux vendre mon iPhone", empêchant la détection d'intention
  vendeur de s'exécuter.
- L'expansion par synonymes utilisait un concept "parapluie" (`apple`) qui
  faisait remonter des MacBook/iPad/AirPods à égalité avec de vrais iPhone
  lors d'une recherche "iPhone" ou "téléphone", diluant la pertinence des
  résultats.
