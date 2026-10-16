// Erreurs HTTP et format de reponse unique de l'API :
//   succes : { ok: true, ... }
//   erreur : { ok: false, error: "<message lisible>", code: "<CODE>", fields?: { champ: message } }
// Les journaux n'affichent jamais de corps de requete (mots de passe, jetons).

export class HttpError extends Error {
  constructor(status, message, code = 'ERROR', fields = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const badRequest = (message, fields) => new HttpError(400, message, 'VALIDATION_ERROR', fields);
export const unauthorized = (message = 'Connexion requise.') => new HttpError(401, message, 'UNAUTHENTICATED');
export const forbidden = (message = 'Accès refusé.') => new HttpError(403, message, 'FORBIDDEN');
export const notFound = (message = 'Ressource introuvable.') => new HttpError(404, message, 'NOT_FOUND');
export const conflict = (message, code = 'CONFLICT') => new HttpError(409, message, code);

export function errorResponse(err, c) {
  if (err instanceof HttpError) {
    const body = { ok: false, error: err.message, code: err.code };
    if (err.fields) body.fields = err.fields;
    return c.json(body, err.status);
  }
  // Violation de contrainte PostgreSQL (unicite, cle etrangere, verification)
  if (err && typeof err.code === 'string' && /^23\d{3}$/.test(err.code)) {
    return c.json({ ok: false, error: 'Conflit avec des données existantes.', code: 'CONSTRAINT' }, 409);
  }
  console.error(`[erreur] ${c.req.method} ${new URL(c.req.url).pathname} :`, err && err.message);
  return c.json({ ok: false, error: 'Erreur interne du serveur.', code: 'INTERNAL' }, 500);
}

/** Lit le corps JSON (objet) ; corps absent ou invalide -> {} ou erreur 400. */
export async function readJson(c) {
  const type = c.req.header('content-type') || '';
  if (!type.includes('application/json')) return {};
  const text = await c.req.text();
  if (!text) return {};
  if (text.length > 100_000) throw new HttpError(413, 'Requête trop volumineuse.', 'PAYLOAD_TOO_LARGE');
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' ? v : {};
  } catch {
    throw new HttpError(400, 'Corps JSON invalide.', 'INVALID_JSON');
  }
}
