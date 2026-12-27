# Azriel Paradise — Migration Netlify → Cloudflare Pages

## Architecture conservée

| Partie | Service | Dossier / fichier |
|---|---|---|
| Site | **Cloudflare Pages** (statique, sans build) | `frontend/` |
| API `/api/*` | **Cloudflare Pages Functions** (Node.js via `nodejs_compat`) | `functions/api/[[path]].mjs` → `backend/src/cloudflare-entry.mjs` |
| Base de données | **Supabase PostgreSQL** (inchangé) | `supabase/*.sql`, `backend/src/db.js` |
| Comptes / sessions | **Supabase Auth** (inchangé) | `backend/src/services/supabase.js` |
| Images | **Supabase Storage** (inchangé) | bucket `images` |

Aucun fichier Netlify (`netlify.toml`, `.netlify/`, `netlify/`, scripts) n'a été supprimé.
Le frontend, le design, les routes `#/…` et toutes les routes API restent identiques.

## Pourquoi Pages Functions (et pas uniquement du statique)

Le backend existant (`backend/src/`) est une application **Hono + `postgres` (TCP) + `jose`** qui
tournait dans une Netlify Function Node.js. Il ne peut pas être servi par du HTML statique.
Les Pages Functions Cloudflare exécutent le même code JavaScript dans le runtime Workers avec
`nodejs_compat` (qui fournit `node:net`, `node:tls`, `node:crypto`) et `connect()` pour les
connexions TCP sortantes vers le pooler Supabase (port 6543).
Aucun Cloudflare Worker séparé n'est nécessaire ; une liaison **Hyperdrive** est facultative
(plan Workers Payant) et peut être activée plus tard pour mutualiser les connexions PostgreSQL.

## Fichiers ajoutés pour Cloudflare

- `wrangler.toml` : `pages_build_output_dir = "frontend"`, `compatibility_date = "2026-12-24"`,
  `compatibility_flags = ["nodejs_compat"]`.
- `frontend/_routes.json` : n'invoque la Function que pour `/api/*` (les fichiers statiques
  restent servis directement, sans consommer le quota de Functions).
- `functions/api/[[path]].mjs` : route `/api/*` vers l'API.
- `backend/src/cloudflare-entry.mjs` : lit les variables dans `env` (et non `process.env`),
  conserve la parité des en-têtes de sécurité de `frontend/_headers` sur les réponses API,
  et gère éventuellement `env.HYPERDRIVE.connectionString`.
- `backend/src/db.js` : option `prepare` parameterisable (par défaut `false`, inchangé pour
  Netlify, les tests et le pooler de transaction ; `true` si Hyperdrive est utilisé).
- `backend/src/middleware.js` : `getClientIp` prend en charge `cf-connecting-ip` après
  `x-nf-client-connection-ip` (aucun changement de comportement sur Netlify).
- `variables-cloudflare.env.example` : modèle sans secret.

`frontend/_headers` (7 règles CSP et cache) est directement compatible avec Cloudflare Pages
et a été validé par `wrangler pages dev`. Le projet Netlify n'avait aucun fichier `_redirects`
et aucune règle de redirection dans `netlify.toml` : il n'y a donc rien à transposer.
Les URL d'images historiques `https://azriel-paradise.netlify.app/img/products/*.jpg` du
catalogue de départ (`backend/src/data/catalog.js`) sont déjà normalisées vers les chemins
locaux par `productImage()` dans `frontend/js/ui.js` (aucune donnée modifiée).

## Variables d'environnement à configurer dans Cloudflare (secret)

Dans **Cloudflare Dashboard → Workers & Pages → azriel-paradise → Settings → Environment variables**,
ajouter pour **Production** (et Preview si souhaité) les mêmes valeurs que dans Netlify :

| Variable | Nature |
|---|---|
| `DATABASE_URL` | **Secret** — URL PostgreSQL du pooler de transaction Supabase, avec `?sslmode=require` obligatoire (`postgresql://…:6543/postgres?sslmode=require`) |
| `SUPABASE_URL` | URL publique du projet Supabase |
| `SUPABASE_ANON_KEY` | Clé publique Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** — clé secrète Supabase (`sb_secret_…` ou JWT `service_role`) |

Facultatives : `SUPABASE_JWT_SECRET`, `ALLOWED_ORIGINS`, `PUBLIC_URL`, `WHATSAPP_NUMBER`,
`SUPPORT_EMAIL`, `WAVE_MERCHANT_LINK`, `WAVE_API_KEY`, `WAVE_WEBHOOK_SECRET`, `COOKIE_SECURE`.

> Les valeurs réelles ne sont **pas** présentes dans ce dossier (`variables-netlify.env` ne
> contient que des modèles avec `[PROJECT_REF]`). Elles doivent être saisies dans Cloudflare
> ou transférées depuis un gestionnaire de secrets, jamais commitées.

## Publication

### Option A — dépôt GitHub existant (recommandé)

Le dépôt `https://github.com/overblack186-cyber/azriel-paradise.git` contenait à l'origine
uniquement un `README.md` sur `main`. Le code complet et toutes les adaptations Cloudflare ont
été commités dans `d7236fb` sur `security-hardening` (worktree propre, aucun secret) et poussés
sur GitHub :

1. `git push -u origin security-hardening` : **effectué** (`d7236fb`).
2. `main` est laissée intacte ; `security-hardening` est la branche de production Cloudflare.
3. Projet Cloudflare Pages `azriel-paradise` connecté au dépôt
   `overblack186-cyber/azriel-paradise`, branche de production `security-hardening`.
4. Paramètres de compilation exacts :
   - **Framework preset** : `None`
   - **Build command** : `npm --prefix backend ci --omit=dev --no-audit --no-fund`
     (indispensable : `functions/api/[[path]].mjs` importe `backend/src/`, dont les dépendances
     `hono`, `jose` et `postgres` ne sont pas versionnées dans `node_modules`)
   - **Build output directory** : `frontend`
   - **Root directory** : `/` (racine du dépôt, pour que `functions/` et `wrangler.toml` soient lus)
   - **Environment variables** : les 4 variables ci-dessus (secrets Production)
5. Déployer puis vérifier `https://azriel-paradise.pages.dev/api/health` et `/api/info`.

### Option B — déploiement direct depuis ce PC

Après `npx wrangler login` et configuration des secrets (`npx wrangler pages secret put …`) :

```powershell
npx wrangler pages deploy frontend --project-name azriel-paradise --branch security-hardening
```

## Après la mise en ligne

1. Dans **Supabase → Authentication → URL Configuration** : ajouter l'URL Cloudflare
   (`https://azriel-paradise.pages.dev` et/ou le domaine personnalisé) comme *Site URL* et
   dans *Redirect URLs*, **sans supprimer** l'ancienne URL Netlify.
2. Si le mode Wave automatique est utilisé, déclarer le webhook
   `https://<domaine-cloudflare>/api/payments/wave/webhook` dans Wave Business.
3. Vérifier `/api/health` (`"status":"ok"`, `"database":"ok"`), puis connexion, catalogue,
   commande, espace vendeur et administration.

## Limites à connaître

- Sur le plan **Workers Free** : 100 000 requêtes Functions / jour, **10 ms de CPU** par
  requête. Les routes lourdes (authentification JWT, calculs de commande) peuvent dépasser
  10 ms → error 1102. Le plan **Workers Paid** (30 s de CPU par défaut) est recommandé en
  production, et nécessaire si vous activez Hyperdrive.
- `Fail open / closed` : choisir **Fail closed** pour `/api/*` afin qu'une exhaustion du quota
  ne serve pas le site sans son backend.
