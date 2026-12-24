// Point d'entree Cloudflare Pages Functions pour l'API Azriel Paradise (/api/*).
// Equivalent de netlify-entry.mjs : meme application Hono, meme base Supabase,
// meme authentification. Seule la source des variables d'environnement change :
// Cloudflare transmet "env" en second argument de fetch(request, env, ctx).
import { createApp } from './app.js';
import { createDb } from './db.js';
import { createSupabase } from './services/supabase.js';
import { HttpError } from './lib/http.js';

const ENV_KEYS = [
  'DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_JWT_SECRET',
  'PUBLIC_URL', 'ALLOWED_ORIGINS', 'COOKIE_SECURE', 'WHATSAPP_NUMBER', 'WAVE_MERCHANT_LINK', 'SUPPORT_EMAIL',
  'WAVE_API_KEY', 'WAVE_WEBHOOK_SECRET', 'WAVE_API_BASE', 'RATE_LIMIT_DISABLED'
];

// Parite avec les en-tetes de frontend/_headers (Cloudflare n'applique pas
// _headers aux reponses generees par les Pages Functions).
const API_HEADERS = {
  'Strict-Transport-Security': 'max-age=15552000; includeSubDomains',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob: https:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests;"
};

function readEnv(env = {}) {
  const out = {};
  for (const k of ENV_KEYS) if (env[k] !== undefined) out[k] = env[k];

  // Compatibilite avec la variable creee par l'extension Supabase de Netlify,
  // pour pouvoir reutiliser exactement les memes valeurs sur Cloudflare.
  const extra = env.SUPABASE_DATABASE_URL;
  if (extra && !out.SUPABASE_URL && /^https:\/\//.test(extra)) out.SUPABASE_URL = extra;
  if (extra && !out.DATABASE_URL && /^postgres(ql)?:\/\//.test(extra)) out.DATABASE_URL = extra;

  // Adresse publique fournie par Cloudflare Pages si PUBLIC_URL n'est pas defini.
  // On prefere l'URL de production (stable) a l'URL de deploiement/preview.
  if (!out.PUBLIC_URL && (env.CF_PAGES_PRODUCTION_URL || env.CF_PAGES_URL)) {
    out.PUBLIC_URL = env.CF_PAGES_PRODUCTION_URL || env.CF_PAGES_URL;
  }

  // Optionnel : liaison Hyperdrive (plan Cloudflare Workers Payant).
  // Sans Hyperdrive, postgres.js se connecte directement au pooler Supabase
  // grace a nodejs_compat + connect() (TCP sortant du runtime Workers).
  const hyperdrive = Boolean(env.HYPERDRIVE && env.HYPERDRIVE.connectionString);
  if (!out.DATABASE_URL && hyperdrive) out.DATABASE_URL = env.HYPERDRIVE.connectionString;
  out.CLOUDFLARE_HYPERDRIVE = hyperdrive;

  return out;
}

const app = createApp({
  getDb: (env) => {
    if (!env.DATABASE_URL) {
      throw new HttpError(503, "Base de données non configurée : ajoutez DATABASE_URL dans les variables d'environnement Cloudflare Pages.", 'NOT_CONFIGURED');
    }
    // Hyperdrive gere son propre pool : les prepared statements doivent rester actifs.
    // En connexion directe au pooler de transaction Supabase (6543), on garde prepare: false.
    return createDb(env.DATABASE_URL, { prepare: env.CLOUDFLARE_HYPERDRIVE === true });
  },
  getAuth: (env) => createSupabase(env)
});

export default {
  async fetch(request, env, ctx) {
    const response = await app.fetch(request, readEnv(env), ctx);
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(API_HEADERS)) {
      if (!headers.has(name)) headers.set(name, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
