// SOURCE de la fonction Netlify (assemblee dans netlify/functions/api.mjs par
// "npm run build:function"). Sert toute l'API Azriel Paradise sous /api/*.
// Le site (dossier frontend) et l'API sont a la meme adresse : les cookies de
// session restent "premiere partie" et proteges (HttpOnly, Secure, SameSite).
// Les secrets sont lus dans les variables d'environnement Netlify, jamais dans le code.
import { createApp } from './app.js';
import { createDb } from './db.js';
import { createSupabase } from './services/supabase.js';
import { HttpError } from './lib/http.js';

const ENV_KEYS = [
  'DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_JWT_SECRET',
  'PUBLIC_URL', 'ALLOWED_ORIGINS', 'COOKIE_SECURE', 'WHATSAPP_NUMBER', 'WAVE_MERCHANT_LINK', 'SUPPORT_EMAIL',
  'WAVE_API_KEY', 'WAVE_WEBHOOK_SECRET', 'WAVE_API_BASE', 'RATE_LIMIT_DISABLED'
];

function readEnv() {
  const env = {};
  for (const k of ENV_KEYS) if (process.env[k] !== undefined) env[k] = process.env[k];
  // Adresse publique fournie automatiquement par Netlify si PUBLIC_URL n'est pas defini.
  if (!env.PUBLIC_URL && process.env.URL) env.PUBLIC_URL = process.env.URL;
  return env;
}

const app = createApp({
  getDb: (env) => {
    if (!env.DATABASE_URL) throw new HttpError(503, 'Base de données non configurée : ajoutez DATABASE_URL dans les variables d’environnement Netlify.', 'NOT_CONFIGURED');
    return createDb(env.DATABASE_URL);
  },
  getAuth: (env) => createSupabase(env)
});

export default async (request) => app.fetch(request, readEnv());

// L'adresse (/api/*) est declaree dans le fichier assemble (voir scripts/build-function.js).
