// Cloudflare Pages Functions : route /api/* vers l'API Azriel Paradise.
// Le site statique reste servi depuis "frontend" (voir wrangler.toml).
import api from '../../backend/src/cloudflare-entry.mjs';

export const onRequest = (context) => api.fetch(context.request, context.env, context);
