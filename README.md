# Azriel Paradise

Boutique en ligne (acheteurs, vendeurs, administration) avec paiement Wave, pour la Côte d’Ivoire.

**Architecture (100 % offres gratuites, sans GitHub) :**

| Partie | Service | Rôle |
|---|---|---|
| Site (frontend) | **Netlify** | Pages HTML/CSS/JS du dossier `frontend/` |
| Backend (API) | **Netlify Functions** | `netlify/functions/api.mjs` → code dans `backend/src/` (JavaScript, Hono) |
| Base de données | **Supabase PostgreSQL** | Comptes, produits, commandes… (`supabase/azriel-paradise.sql`) |
| Connexion des comptes | **Supabase Auth** | Mots de passe hachés, e-mails de confirmation et de réinitialisation |
| Images | **Supabase Storage** | Photos produits, avatars, logos (bucket `images`) |

Le site et l’API sont à la **même adresse** (`https://votre-site.netlify.app` et `…/api/…`) :
aucune URL de backend à configurer dans le frontend, et pas de problème CORS.

> Le backend est en **JavaScript (Node.js)**, pas en Python : il n’y a aucun fichier Python dans le projet.

```
azriel paradise/
├── Azriel Paradise.html      Double-clic : aperçu du site sans serveur
├── netlify.toml              Configuration Netlify
├── netlify/functions/api.mjs Fonction Netlify qui sert l’API /api/*
├── frontend/                 Le site (HTML, CSS, JS séparés) + _headers (sécurité)
├── backend/
│   ├── src/                  API : routes, services (commandes, Wave, Supabase), sécurité
│   ├── sql/                  Schéma PostgreSQL (source)
│   ├── scripts/              build-sql.js, build-frontend.js
│   └── tests/                41 tests automatisés (vrai PostgreSQL embarqué)
└── supabase/
    ├── azriel-paradise.sql           À exécuter une fois dans Supabase
    └── promouvoir-administrateur.sql Donne le rôle admin (Ismo, Evane)
```

---

## Limites des offres gratuites (vérifiées le 16/10/2026)

* **Netlify (gratuit)** : 300 crédits par mois. Une mise en ligne coûte 15 crédits, 1 Go de trafic 20 crédits,
  10 000 requêtes 2 crédits. Pas de carte bancaire. Si les crédits sont épuisés, le site peut être
  suspendu jusqu’au mois suivant : surveillez la page « Usage » de Netlify.
* **Supabase (gratuit)** : 500 Mo de base, 1 Go d’images, 50 000 utilisateurs actifs par mois, 5 Go de trafic.
  ⚠️ **Le projet est mis en pause après 7 jours sans aucune visite** : il faut alors le réactiver
  (bouton « Restore » dans Supabase). Les données ne sont pas perdues.
* **E-mails de Supabase** : le service d’e-mail intégré n’envoie que **quelques e-mails par heure**.
  Pour une vraie boutique, branchez un SMTP gratuit (par exemple Brevo, 300 e-mails/jour) dans
  Supabase > Authentication > Emails > SMTP Settings.

---

## Mise en ligne pas à pas (débutant)

### Étape A — Supabase (base de données et comptes)
1. Créez un compte sur https://supabase.com, puis **New project**.
   Nom : `azriel-paradise`. Choisissez un **mot de passe de base de données** et **notez-le**.
   Région : la plus proche (ex. Europe). Offre : **Free**.
2. Menu de gauche **SQL Editor** > **New query**. Ouvrez le fichier `supabase/azriel-paradise.sql`
   dans VS Code, copiez **tout** son contenu, collez-le, puis cliquez **Run**. Le message attendu est « Success ».
3. **Authentication > URL Configuration** :
   * *Site URL* : l’adresse de votre site Netlify (ex. `https://azriel-paradise.netlify.app`).
   * *Redirect URLs* : ajoutez la même adresse.
4. Récupérez **4 valeurs** (à garder secrètes, ne les envoyez à personne) :
   * **Project Settings > Data API** : `Project URL`.
   * **Project Settings > API Keys** : la clé publique (`anon` ou `sb_publishable_…`) et la clé secrète
     (`service_role` ou `sb_secret_…`).
   * Bouton **Connect** (en haut) > **Transaction pooler** : l’adresse `postgresql://…:6543/postgres`.
     Remplacez `[YOUR-PASSWORD]` par le mot de passe de l’étape 1.

### Étape B — Netlify (site et backend)
Dans VS Code : menu **Terminal > Nouveau terminal**. Le terminal s’ouvre en bas, déjà placé dans le
dossier `azriel paradise`. Tapez les commandes **une par une**, en validant chacune avec Entrée :

```bash
npx netlify-cli login
```
(une page s’ouvre dans le navigateur : cliquez **Authorize**)

```bash
npx netlify-cli sites:create --name azriel-paradise
```
(si le nom est déjà pris, choisissez-en un autre ; si vous avez déjà un site, utilisez plutôt
`npx netlify-cli link` et choisissez-le)

Dans Netlify : **Site configuration > Environment variables > Add a variable**. Ajoutez :

| Nom | Valeur |
|---|---|
| `DATABASE_URL` | adresse « Transaction pooler » (étape A4) |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | clé publique |
| `SUPABASE_SERVICE_ROLE_KEY` | clé secrète (cochez « Contains secret values ») |

Puis, dans le terminal :

```bash
npx netlify-cli deploy --prod
```

Vérification : ouvrez `https://VOTRE-SITE.netlify.app/api/health`. La page doit afficher `"status":"ok"` et `"database":"ok"`.

### Étape C — Administrateurs Ismo et Evane
1. Sur le site : **Connexion > Créer un compte** avec l’identifiant `Ismo`, puis confirmez l’e-mail reçu.
2. Dans Supabase > **SQL Editor**, collez le contenu de `supabase/promouvoir-administrateur.sql` et cliquez **Run**.
3. Recommencez avec `Evane` (remplacez `'Ismo'` par `'Evane'` dans le script).
4. Connexion sur le site : bouton **Connexion**, puis identifiant `Ismo` (ou l’e-mail) et votre mot de passe.
   Vous arrivez directement dans **Administration**.

Personne ne peut devenir administrateur depuis le site : il faut accéder à votre tableau de bord Supabase.

### Après chaque modification du code
```bash
npx netlify-cli deploy --prod
```
Si vous modifiez `frontend/js/…`, reconstruisez d’abord le fichier unique :
`cd backend`, `npm run build:front`, `cd ..`.

---

## Paiement Wave
* **Par défaut (mode manuel)** : le client paie via le lien marchand Wave et envoie sa preuve sur WhatsApp.
  La commande reste « En attente de paiement » jusqu’à ce qu’un administrateur vérifie le paiement dans
  Wave Business, puis clique **Confirmer le paiement reçu**. Le navigateur ne peut jamais marquer une commande payée.
* **Mode automatique (facultatif)** : avec un compte Wave Business, ajoutez `WAVE_API_KEY` et
  `WAVE_WEBHOOK_SECRET` dans Netlify, puis déclarez le webhook `https://VOTRE-SITE.netlify.app/api/payments/wave/webhook`.
  La signature est vérifiée par le serveur. Ce mode n’a pas pu être testé avec un vrai compte Wave.

Variables facultatives : `WHATSAPP_NUMBER` (défaut 2250103434830), `WAVE_MERCHANT_LINK`, `SUPPORT_EMAIL`,
`SUPABASE_JWT_SECRET` (uniquement pour un ancien projet Supabase en HS256).

---

## Sécurité
* Mots de passe hachés par Supabase Auth ; session dans des cookies **HttpOnly, Secure, SameSite=Lax**.
* Révocation immédiate : déconnexion, changement de mot de passe, suspension et bannissement suppriment les sessions.
* Rôles vérifiés **côté serveur** sur chaque route (acheteur, vendeur approuvé, administrateur).
* Base : **RLS activé sur toutes les tables, sans aucune politique**, et droits retirés aux rôles publics.
  Le navigateur ne peut jamais lire la base ; seule la fonction Netlify y accède.
* Clé secrète Supabase uniquement dans les variables Netlify, jamais dans le code ni dans le site.
* Protection CSRF (vérification de l’origine), limitation des tentatives, verrouillage du compte après 5 échecs,
  validation de toutes les entrées, requêtes SQL paramétrées, CSP stricte (`frontend/_headers`).
* Images : contenu réellement vérifié (JPEG, PNG ou WebP), 5 Mo max. Non ré-encodées : les métadonnées EXIF sont conservées.

## Catalogue
* 15 produits de base, avec un stock initial de 10 (ajustable dans Administration > Produits).
* **2 produits sont masqués par défaut** (« Rolex – Vendor », décrit comme une réplique, et « Bracelet LV – Vendor »,
  imitation de marque). Vendre des contrefaçons est illégal : vérifiez avant de les publier.
* Les images d’origine venaient de `resellparadise.fr`, domaine qui n’existe plus : téléversez de vraies photos.

## Développement et tests
```bash
cd backend
npm install
npm test
```
Les 41 tests utilisent un **vrai PostgreSQL embarqué** (PGlite) avec le schéma de production. Supabase Auth y
est remplacé par une imitation (`tests/helpers.js`, tests uniquement) : l’intégration avec le vrai Supabase
se vérifie après la mise en ligne, avec `/api/health` et une inscription réelle.

Scripts : `npm run build:sql` (régénère `supabase/azriel-paradise.sql`), `npm run build:front` (régénère `frontend/js/app.bundle.js`).

## Aperçu sans serveur
Double-cliquez sur `Azriel Paradise.html` : catalogue, fiches produits, recherche, panier et réglages
d’affichage fonctionnent. Comptes, commandes et administration nécessitent la version en ligne (un bandeau l’indique).
