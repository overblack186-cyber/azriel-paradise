# Azriel Paradise

Plateforme e-commerce (acheteurs, vendeurs, administration) avec paiement Wave,
pour la Côte d’Ivoire. Une seule application : le serveur Node.js sert à la fois
l’API et le site.

```
azriel paradise/
├── backend/            Serveur Node.js + Express + SQLite
│   ├── server.js       Démarrage
│   ├── app.js          Assemblage de l’application (sécurité, routes)
│   ├── db/             Base : schema.sql, migrations.js, catalogSeed.js, repositories/
│   ├── routes/         API : auth, account, shop (favoris/panier/commandes), payments,
│   │                   seller, admin, products, search, memory, recommendations, chat, lia
│   ├── services/       Commandes, livraison, Wave, images, e-mail, journal, sécurité
│   ├── middleware/     Sessions, rôles, CSRF, en-têtes, limitation des tentatives
│   ├── ai/             Assistant IA local, recherche intelligente, recommandations
│   ├── scripts/        create-admin.js, preview-server.js (test local)
│   └── tests/          42 tests automatisés
├── frontend/           Site (HTML, CSS et JavaScript séparés, sans style ni script en ligne)
│   ├── index.html
│   ├── css/app.css
│   └── js/             app.js, api.js, store.js, prefs.js, router.js, ui.js, icons.js, views/
└── docs/apercu/        Captures d’écran
```

---

## 0. Ouvrir ou partager le site sans rien installer

Double-cliquez sur **`Azriel Paradise.html`** (à la racine du dossier). Le site
s’ouvre dans le navigateur, sans serveur et sans installation. Pour le partager,
envoyez **le dossier entier** (par exemple compressé en .zip) : la personne
l’ouvre de la même façon.

Dans cet **aperçu**, un bandeau le signale, et voici ce qui fonctionne :
* **Disponible** : le vrai catalogue de base, les catégories, les fiches produits,
  la recherche, le panier (gardé dans le navigateur), et les réglages
  d’apparence et d’accessibilité.
* **Indisponible, avec un message clair** : comptes, connexion, favoris,
  commandes, paiement, espace vendeur et **administration**. Ces fonctions
  exigent un serveur et une base de données : elles marchent sur la version
  publiée en ligne (section 4). Rien n’y est simulé.

Si vous modifiez un fichier de `frontend/js/`, reconstruisez le fichier unique :
`cd backend` puis `npm run build:front`.

### Se connecter à l’administration
L’administration n’existe que sur la **version en ligne**. Une fois le site publié :
1. Créez le compte, une seule fois, dans l’onglet **Shell** de Render :
   `ADMIN_USERNAME=Ismo ADMIN_EMAIL=votre@email.com npm run create-admin`
   (puis la même commande avec `Evane`). Le mot de passe est demandé à l’écran.
2. Sur le site : cliquez **Connexion** en bas à droite, puis tapez **`Ismo`** (ou l’e-mail)
   et le mot de passe choisi. Vous arrivez directement dans **Administration**.

---

## 1. Installation et lancement (développeurs)

Prérequis : **Node.js 20 ou plus récent** (testé avec Node 24).

```bash
cd backend
npm install
```

Si npm affiche « install scripts not yet covered by allowScripts » pour
`better-sqlite3` et que le démarrage échoue, autorisez-le puis réinstallez :

```bash
npm install-scripts approve better-sqlite3
```

Copiez la configuration (une fois) :

```bash
copy .env.example .env
```

Démarrez :

```bash
npm start
```

Ouvrez ensuite **http://localhost:3001**. Le frontend est servi par le même
serveur : il n’y a rien d’autre à lancer.

Au premier démarrage, la base `backend/db/asriel.sqlite` est créée et remplie
avec les 15 produits de l’ancienne page (prix, descriptions, poids et
dimensions). Elle n’est **jamais** réinitialisée par la suite.

### Tests automatisés

```bash
npm test
```

Les tests utilisent une base temporaire : la vraie base n’est pas touchée.

### Essai manuel avec des comptes de démonstration

```bash
node scripts/preview-server.js
```

Lance le site sur http://localhost:3002 avec une **base temporaire séparée**
et trois comptes de test (acheteur, vendeur, administrateur), dont les
identifiants sont écrits dans `backend/scripts/preview-accounts.json`.
À ne jamais utiliser en production.

---

## 2. Créer les administrateurs (Ismo et Evane)

Le rôle administrateur ne peut être donné que par ce script : aucune page ni
aucune requête du site ne le permet. Dans `backend/`, sous PowerShell :

```powershell
$env:ADMIN_USERNAME="Ismo"; $env:ADMIN_EMAIL="adresse-de-ismo@exemple.com"; npm run create-admin
```

```powershell
$env:ADMIN_USERNAME="Evane"; $env:ADMIN_EMAIL="adresse-de-evane@exemple.com"; npm run create-admin
```

Le script demande le mot de passe au clavier, sans l’afficher (12 caractères
minimum). Chaque administrateur se connecte ensuite avec **son identifiant OU
son e-mail, plus son mot de passe**. L’identifiant seul ne donne aucun accès.

* Changer le mot de passe d’un administrateur : relancez la même commande en ajoutant `-- --reset-password`.
* Les administrateurs ne peuvent pas être suspendus, bannis ou supprimés depuis
  l’interface, ni par un autre administrateur.

---

## 3. Variables d’environnement (`backend/.env`)

| Variable | Rôle | Obligatoire |
|---|---|---|
| `PORT` | Port du serveur (3001) | non |
| `NODE_ENV` | `production` en ligne : cookies sécurisés et HSTS | **oui en production** |
| `PUBLIC_URL` | Adresse publique du site (liens Wave et réinitialisation) | **oui en production** |
| `TRUST_PROXY` | `true` derrière un hébergeur ou un proxy HTTPS | selon l’hébergeur |
| `DB_PATH` | Fichier SQLite, sur un disque **persistant** | non |
| `UPLOAD_DIR` | Images téléversées, sur un disque **persistant** | non |
| `ALLOWED_ORIGINS` | Autres domaines autorisés à appeler l’API | non |
| `SESSION_DAYS` | Durée des sessions (30 jours) | non |
| `WAVE_MERCHANT_LINK` | Lien marchand Wave (mode manuel) | non |
| `WHATSAPP_NUMBER` | Numéro WhatsApp du support | non |
| `WAVE_API_KEY` / `WAVE_WEBHOOK_SECRET` | Paiement Wave automatique (API Checkout) | pour le mode automatique |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | E-mails de réinitialisation | pour l’e-mail |
| `SUPPORT_EMAIL` | E-mail affiché dans l’Aide | non |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Utilisés **uniquement** par `create-admin` | non |

Aucune clé secrète n’est présente dans le code. `.env` est exclu par `.gitignore`.

---

## 4. Déploiement

**Méthode la plus rapide (Render, environ 15 minutes)** : tout est préparé (`Dockerfile`, `render.yaml`).

1. Créez un compte GitHub et un compte Render (https://render.com).
2. Envoyez ce dossier dans un dépôt GitHub **privé** (GitHub Desktop : « Add local repository », puis « Publish »).
   Le `.gitignore` exclut déjà `.env`, la base et les images.
3. Sur Render : **New > Blueprint**, choisissez le dépôt. Render lit `render.yaml` : service Docker,
   disque persistant de 1 Go monté sur `/data` (offre Starter, payante) et contrôle de santé `/api/health`.
4. Renseignez `PUBLIC_URL` avec l’adresse donnée par Render (`https://….onrender.com`), puis lancez le déploiement.
5. Dans l’onglet **Shell** du service, créez les administrateurs :
   `ADMIN_USERNAME=Ismo ADMIN_EMAIL=… npm run create-admin`, puis la même chose pour Evane.
6. Vérifiez : `https://…/api/health`, inscription, connexion, commande test, connexion admin.

Avec Docker sur un VPS : `docker build -t azriel .` puis
`docker run -d -p 80:3001 -v azriel-data:/data -e PUBLIC_URL=https://votre-domaine azriel`
(derrière un proxy HTTPS comme Caddy ou Nginx).

**Règles générales, quel que soit l’hébergeur :**

1. Choisissez un hébergeur Node.js avec **disque persistant** (Render, Railway,
   Fly.io, ou un VPS). Sans disque persistant, la base SQLite et les photos
   sont perdues à chaque redémarrage.
2. Envoyez les dossiers `backend/` et `frontend/` ensemble (le serveur sert `../frontend`).
3. Commande de construction : `cd backend && npm install`. Commande de démarrage : `cd backend && npm start`.
4. Variables : `NODE_ENV=production`, `PUBLIC_URL=https://votre-domaine`, `TRUST_PROXY=true`,
   `DB_PATH` et `UPLOAD_DIR` sur le disque persistant, plus les variables Wave et SMTP si besoin.
5. Activez HTTPS (obligatoire en production, les cookies de session sont alors « Secure »).
6. Créez les administrateurs avec `npm run create-admin` dans la console de l’hébergeur.
7. **Wave automatique** : dans Wave Business, créez la clé API et le webhook
   `https://votre-domaine/api/payments/wave/webhook`, puis renseignez
   `WAVE_API_KEY` et `WAVE_WEBHOOK_SECRET`. Vérifiez dans la documentation de
   votre compte que le format de signature (`Wave-Signature: t=…,v1=…`) et le
   nom de l’événement (`checkout.session.completed`) correspondent à
   `backend/services/wave.js`.
8. Sauvegardez régulièrement `asriel.sqlite` et le dossier des images.

Migration future vers PostgreSQL : seul `backend/db/database.js` est à réécrire
(voir ses commentaires).

---

## 5. État des fonctionnalités

### Terminées et testées (tests automatisés et/ou navigateur)

* **Comptes** : inscription, connexion par e-mail ou nom d’utilisateur, mots de passe hachés (scrypt),
  sessions par cookie HttpOnly, déconnexion effective, verrouillage temporaire après 5 échecs,
  limitation des tentatives, protection CSRF, réinitialisation par lien à usage unique.
* **Rôles contrôlés côté serveur** : acheteur, vendeur (après validation par un admin), administrateur.
  Le navigateur ne peut pas s’attribuer un rôle (testé), et l’assistant IA ne peut plus en changer.
* **Administration** : statistiques, recherche d’utilisateurs, distinction acheteurs, vendeurs et admins,
  validation, refus et retrait des vendeurs, suspension (avec durée) et bannissement avec motif,
  suppression avec saisie de confirmation (anonymisation, commandes conservées), produits
  (création, modification, masquage, blocage, suppression), catégories, commandes et statuts,
  confirmation manuelle des paiements Wave, signalements, paiements, journal de toutes les actions.
* **Vendeurs** : boutique (nom, logo, description, coordonnées, délai de préparation, fermeture
  temporaire), produits avec photos (vérifiées et réencodées), stock, promotions, commandes limitées
  à leurs propres articles. La propriété est vérifiée à chaque modification.
* **Acheteurs** : catalogue, recherche tolérante aux fautes, favoris liés au compte, panier (visiteur
  puis fusion à la connexion), commande avec prix, stock et livraison **recalculés par le serveur**,
  anti-doublon, stock protégé contre les achats simultanés, annulation, suivi, reçu, notifications.
* **Paiement** : le navigateur ne peut jamais marquer une commande payée. Payée = webhook Wave signé
  (testé avec signatures valides, fausses et rejouées) ou confirmation manuelle d’un administrateur.
* **Paramètres** : 10 catégories (voir le détail ci-dessous), menu latéral sur ordinateur, une page
  par catégorie sur mobile.
* **Interface** : bleu d’origine, barre de navigation inférieure (Accueil, Favoris, Panier, Profil),
  responsive testé à 375 px et 1280 px sans débordement sur 22 pages, thème clair, sombre ou
  automatique, réduction des animations, navigation au clavier, libellés pour lecteurs d’écran.
* **Données** : migrations versionnées sans perte (testé sur une base de l’ancien backend).

### Implémentées mais non testées de bout en bout

* **Wave API Checkout** (`WAVE_API_KEY`) : le code d’appel est prêt, mais il n’a pas pu être testé
  sans compte marchand. La vérification du webhook, elle, est testée.
* **E-mails SMTP** de réinitialisation : prêts, mais aucun serveur SMTP n’était disponible pour l’essai.
* **Assistant Lia (Ollama)** : nécessite Ollama installé localement.

### Problèmes connus

* **Images des produits d’origine** : elles venaient de `resellparadise.fr`, domaine qui n’existe plus
  (elles étaient déjà cassées dans l’ancienne page). Le site affiche une icône à la place.
  Téléversez de nouvelles photos depuis l’administration (champ URL) ou depuis l’espace vendeur.
* **Stock initial** : l’ancienne page affichait « En stock » sans quantité. Un stock de 10 a été
  attribué à chaque produit : ajustez-le dans Administration > Produits.
* **Contenus juridiques** : les CGU et la politique de confidentialité sont des bases à faire
  valider par un juriste. Le catalogue contient des articles décrits comme « réplique » de marques
  (Rolex, Louis Vuitton) : la vente de contrefaçons est illégale dans de nombreux pays, y compris
  en Côte d’Ivoire. Vérifiez ce point avant la mise en ligne.
* La limitation des tentatives est gardée en mémoire : avec plusieurs instances du serveur,
  il faudrait un stockage partagé (Redis).

---

## 6. Paramètres : ce qui fonctionne réellement

| Catégorie | Fonctionnel (enregistré en base) | Indisponible ou externe |
|---|---|---|
| Mon compte | Photo, prénom et nom, téléphone, e-mail (avec mot de passe), export JSON, suppression | Nom d’utilisateur non modifiable (choix volontaire) |
| Sécurité | Changement du mot de passe, sessions actives, déconnexion d’un ou de tous les autres appareils, historique des connexions, alertes (nouvel appareil, mot de passe, e-mail, verrouillage) | Double authentification : « Bientôt disponible » |
| Apparence | Thème sombre, clair ou automatique, 6 couleurs (bleu d’origine par défaut), taille du texte, animations, libellés de la barre, restauration | — |
| Notifications | Commandes et livraisons, ventes (vendeurs), alertes favoris, promotions (consentement horodaté), sécurité toujours active | E-mail et push : indisponibles |
| Confidentialité | Personnalisation (désactivée, rien n’est enregistré), effacement de l’historique, information sur les cookies, export, suppression | — |
| Préférences d’achat | Carnet d’adresses avec adresse principale (préremplie à la commande), mode de livraison préféré | Langue (français) et devise (FCFA) uniques ; moyens de paiement enregistrés non proposés (Wave) |
| Favoris | Consultation, retrait, tout vider, synchronisation par le compte, alertes de prix et de stock | — |
| Paramètres vendeur (vendeurs seulement) | Nom, logo, description, téléphone et e-mail pro, délai de préparation, fermeture temporaire | Versements aux vendeurs : gérés hors site |
| Langue et accessibilité | Fuseau horaire, format de date, contraste élevé, clavier, lecteurs d’écran | Autres langues : non disponibles |
| Aide | FAQ, WhatsApp, signalement d’un problème (suivi et réponse de l’admin), CGU, confidentialité, version | E-mail du support si `SUPPORT_EMAIL` est défini |

Pour un visiteur non connecté, l’apparence et l’accessibilité sont conservées
dans le navigateur. Une fois connecté, elles suivent le compte sur tous ses
appareils.

---

## 7. Principales routes de l’API

* `/api/auth` : register, login, logout, me, forgot, reset
* `/api/account` : profil, e-mail, mot de passe, préférences, sessions, connexions, adresses, avatar,
  demande vendeur, export, notifications, signalements, suppression
* `/api/products`, `/api/search`, `/api/recommendations` (public)
* `/api/favorites`, `/api/cart`, `/api/orders` (connecté)
* `/api/payments` : config, wave/checkout, wave/webhook
* `/api/seller/*` (vendeur approuvé), `/api/admin/*` (administrateur)

Format des réponses : `{ "ok": true, … }` ou `{ "ok": false, "error": "message", "code": "CODE", "fields": {…} }`.
