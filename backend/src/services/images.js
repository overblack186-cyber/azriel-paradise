// Televersement d'images vers Supabase Storage (bucket public "images").
// Controle du CONTENU (signature binaire JPEG/PNG/WebP), pas seulement de
// l'extension ; 5 Mo max ; nom de fichier aleatoire.
// Limite connue : l'image n'est pas reencodee (aucune bibliotheque native de
// traitement d'image dans la fonction) ; les metadonnees EXIF eventuelles sont
// donc conservees. Conseil : envoyer des photos sans localisation.
import { badRequest } from '../lib/http.js';

export const MAX_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_PRODUCT = 8;

function sniff(bytes) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { type: 'image/png', ext: 'png' };
  if (bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null;
}

/** Lit les fichiers du champ "images" d'un formulaire multipart et les valide. */
export async function readImages(c, max = 5) {
  const type = c.req.header('content-type') || '';
  if (!type.includes('multipart/form-data')) throw badRequest('Envoi de fichier attendu (multipart/form-data).');
  const len = Number(c.req.header('content-length') || 0);
  if (len > MAX_BYTES * max + 100_000) throw badRequest('Fichiers trop volumineux (5 Mo maximum par image).');
  const form = await c.req.formData();
  const files = form.getAll('images').filter(f => f && typeof f === 'object' && 'arrayBuffer' in f).slice(0, max);
  if (!files.length) throw badRequest('Aucune image reçue (champ "images").');
  const out = [];
  for (const f of files) {
    if (f.size > MAX_BYTES) throw badRequest('Fichier trop volumineux (5 Mo maximum).');
    const bytes = new Uint8Array(await f.arrayBuffer());
    const kind = sniff(bytes);
    if (!kind) throw badRequest('Formats acceptés : JPEG, PNG, WebP.');
    out.push({ bytes, ...kind });
  }
  return out;
}

export function randomName(prefix, ext) {
  const rnd = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}/${rnd}.${ext}`;
}
