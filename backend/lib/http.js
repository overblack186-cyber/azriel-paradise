/**
 * lib/http.js
 * ----------------------------------------------------------------------------
 * Outils communs aux routes :
 *   - HttpError : erreur portant un code HTTP et un message affichable ;
 *   - asyncHandler : capture les erreurs des handlers async ;
 *   - errorHandler : format de reponse d'erreur unique pour toute l'API :
 *       { ok: false, error: "<message lisible>", code: "<CODE>", fields?: {...} }
 *     Les reponses de succes des nouvelles routes suivent { ok: true, ... }.
 *
 * Les journaux n'affichent jamais le corps des requetes (mots de passe,
 * jetons...) : seulement la methode, le chemin et le message d'erreur.
 * ----------------------------------------------------------------------------
 */

class HttpError extends Error {
  constructor(status, message, code = 'ERROR', fields = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const badRequest = (message, fields) => new HttpError(400, message, 'VALIDATION_ERROR', fields);
const unauthorized = (message = 'Connexion requise.') => new HttpError(401, message, 'UNAUTHENTICATED');
const forbidden = (message = 'Accès refusé.') => new HttpError(403, message, 'FORBIDDEN');
const notFound = (message = 'Ressource introuvable.') => new HttpError(404, message, 'NOT_FOUND');
const conflict = (message, code = 'CONFLICT') => new HttpError(409, message, code);

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Erreurs de parsing JSON d'Express
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Corps JSON invalide.', code: 'INVALID_JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Requête trop volumineuse.', code: 'PAYLOAD_TOO_LARGE' });
  }
  // Erreurs multer (televersement)
  if (err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Fichier trop volumineux (5 Mo maximum).' : 'Téléversement refusé.';
    return res.status(400).json({ ok: false, error: msg, code: err.code });
  }
  if (err instanceof HttpError) {
    const body = { ok: false, error: err.message, code: err.code };
    if (err.fields) body.fields = err.fields;
    return res.status(err.status).json(body);
  }
  // Contraintes SQLite (unicite, cles etrangeres...)
  if (err.code && String(err.code).startsWith('SQLITE_CONSTRAINT')) {
    return res.status(409).json({ ok: false, error: 'Conflit avec des données existantes.', code: 'CONSTRAINT' });
  }
  console.error(`[erreur] ${req.method} ${req.path} :`, err.message);
  res.status(500).json({ ok: false, error: 'Erreur interne du serveur.', code: 'INTERNAL' });
}

module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict, asyncHandler, errorHandler };
