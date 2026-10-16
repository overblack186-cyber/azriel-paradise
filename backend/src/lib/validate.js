/**
 * src/lib/validate.js
 * ----------------------------------------------------------------------------
 * Validation minimale et explicite des donnees entrantes. Chaque route decrit
 * les champs qu'elle accepte ; tout champ non decrit est ignore (impossible,
 * par exemple, d'envoyer "role": "admin" dans une inscription).
 *
 *   const data = validate(req.body, {
 *     username: v.string({ min: 3, max: 30, pattern: USERNAME_RE }),
 *     age:      v.int({ min: 0, optional: true })
 *   });
 * ----------------------------------------------------------------------------
 */

import { badRequest } from './http.js';

export const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
export const PHONE_RE = /^\+?[0-9 ]{8,20}$/;

function rule(check) { return check; }

export const v = {
  string: ({ min = 0, max = 1000, pattern, optional = false, trim = true, label, oneOf, lower = false } = {}) => rule((value) => {
    if (value === undefined || value === null || value === '') {
      if (optional) return { value: undefined };
      return { error: 'Champ requis.' };
    }
    if (typeof value !== 'string') return { error: 'Doit être un texte.' };
    let s = trim ? value.trim() : value;
    if (lower) s = s.toLowerCase();
    if (s.length < min) return { error: `${min} caractères minimum.` };
    if (s.length > max) return { error: `${max} caractères maximum.` };
    if (pattern && !pattern.test(s)) return { error: label || 'Format invalide.' };
    if (oneOf && !oneOf.includes(s)) return { error: `Valeur non autorisée (${oneOf.join(', ')}).` };
    return { value: s };
  }),
  int: ({ min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, optional = false } = {}) => rule((value) => {
    if (value === undefined || value === null || value === '') {
      if (optional) return { value: undefined };
      return { error: 'Champ requis.' };
    }
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isInteger(n)) return { error: 'Doit être un nombre entier.' };
    if (n < min) return { error: `Minimum ${min}.` };
    if (n > max) return { error: `Maximum ${max}.` };
    return { value: n };
  }),
  number: ({ min = -Infinity, max = Infinity, optional = false } = {}) => rule((value) => {
    if (value === undefined || value === null || value === '') {
      if (optional) return { value: undefined };
      return { error: 'Champ requis.' };
    }
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return { error: 'Doit être un nombre.' };
    if (n < min) return { error: `Minimum ${min}.` };
    if (n > max) return { error: `Maximum ${max}.` };
    return { value: n };
  }),
  bool: ({ optional = false } = {}) => rule((value) => {
    if (value === undefined || value === null) {
      if (optional) return { value: undefined };
      return { error: 'Champ requis.' };
    }
    if (typeof value === 'boolean') return { value };
    if (value === 1 || value === 0) return { value: value === 1 };
    return { error: 'Doit être vrai ou faux.' };
  }),
  url: ({ optional = false } = {}) => rule((value) => {
    if (value === undefined || value === null || value === '') {
      if (optional) return { value: undefined };
      return { error: 'Champ requis.' };
    }
    if (typeof value !== 'string' || value.length > 1000) return { error: 'URL invalide.' };
    try {
      const u = new URL(value.trim());
      if (!['http:', 'https:'].includes(u.protocol)) return { error: 'URL http(s) attendue.' };
      return { value: u.toString() };
    } catch {
      return { error: 'URL invalide.' };
    }
  })
};

/**
 * Valide `input` selon `schema`. Leve une erreur 400 avec le detail par champ
 * si au moins un champ est invalide. Ne retourne que les champs du schema
 * (et seulement ceux qui ont une valeur).
 */
export function validate(input, schema) {
  const src = input && typeof input === 'object' ? input : {};
  const out = {};
  const fields = {};
  for (const [key, check] of Object.entries(schema)) {
    const { value, error } = check(src[key]);
    if (error) fields[key] = error;
    else if (value !== undefined) out[key] = value;
  }
  if (Object.keys(fields).length) throw badRequest('Certains champs sont invalides.', fields);
  return out;
}

export function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw badRequest('Identifiant invalide.');
  return n;
}


const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Identifiant de compte (UUID Supabase). */
export function parseUuid(value) {
  if (typeof value !== 'string' || !UUID_RE.test(value)) throw badRequest('Identifiant invalide.');
  return value.toLowerCase();
}
