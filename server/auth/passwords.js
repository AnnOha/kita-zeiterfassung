import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_BYTES = 64;

// scrypt runs synchronously on purpose: login attempts are handled one after another,
// so parallel guesses cannot slip past the throttle.
export function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEY_BYTES);
  return `${salt.toString('base64')}:${key.toString('base64')}`;
}

// Compared against for unknown usernames, so that both cases take equally long.
const UNKNOWN_USER_HASH = hashPassword(randomBytes(16).toString('hex'));

export function verifyPassword(password, stored = UNKNOWN_USER_HASH) {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'base64'));
  return timingSafeEqual(scryptSync(password, salt, key.length), key);
}
