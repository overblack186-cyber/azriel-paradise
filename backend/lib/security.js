/**
 * lib/security.js
 * ----------------------------------------------------------------------------
 * Primitives de securite, sans dependance externe (module crypto de Node) :
 *   - hachage des mots de passe avec scrypt (sel aleatoire par compte) ;
 *   - generation de jetons aleatoires (sessions, reinitialisation) ;
 *   - empreinte SHA-256 des jetons : la base ne stocke JAMAIS un jeton en
 *     clair, seulement son empreinte. Une fuite de la base ne permet donc
 *     pas d'usurper une session.
 * ----------------------------------------------------------------------------
 */

const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

// Parametres scrypt (recommandations OWASP : N=2^15 minimum en 2024+).
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
const MAXMEM = 128 * SCRYPT_N * SCRYPT_R * 2;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, KEY_LEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: MAXMEM });
  return ['scrypt', SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString('base64'), key.toString('base64')].join('$');
}

async function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, 'base64');
  const N = Number(n), R = Number(r), P = Number(p);
  const key = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, {
    N, r: R, p: P, maxmem: 128 * N * R * 2
  });
  return crypto.timingSafeEqual(key, expected);
}

// Hash factice calcule une fois : sert a faire "le meme travail" quand
// l'identifiant n'existe pas, pour ne pas reveler son existence par le temps
// de reponse.
let dummyHashPromise = null;
function dummyHash() {
  if (!dummyHashPromise) dummyHashPromise = hashPassword(crypto.randomBytes(16).toString('hex'));
  return dummyHashPromise;
}

function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

/** Comparaison a temps constant de deux chaines (signatures, etc.) */
function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

module.exports = { hashPassword, verifyPassword, dummyHash, randomToken, sha256, safeEqual };
