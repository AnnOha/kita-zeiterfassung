import { createHash, randomBytes } from 'node:crypto';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const COOKIE_NAME = 'kita_session';
const COOKIE_FLAGS = 'HttpOnly; SameSite=Strict; Path=/';

// Only the hash is stored: a copy of the database does not let anyone take over a session.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function createSession(db, userId, now) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE last_seen < ?').run(now.getTime() - IDLE_TIMEOUT_MS);
  db.prepare('INSERT INTO sessions (token_hash, user_id, last_seen) VALUES (?, ?, ?)')
    .run(hashToken(token), userId, now.getTime());
  return token;
}

// Returns the session and restarts its idle timer, or null if it is unknown or expired.
export function resumeSession(db, token, now) {
  const tokenHash = hashToken(token);
  const row = db.prepare('SELECT user_id, last_seen FROM sessions WHERE token_hash = ?')
    .get(tokenHash);
  if (!row) return null;
  if (now.getTime() - row.last_seen > IDLE_TIMEOUT_MS) {
    deleteSession(db, tokenHash);
    return null;
  }
  db.prepare('UPDATE sessions SET last_seen = ? WHERE token_hash = ?')
    .run(now.getTime(), tokenHash);
  return { tokenHash, userId: row.user_id };
}

export function deleteSession(db, tokenHash) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function deleteUserSessions(db, userId, keepTokenHash = '') {
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?')
    .run(userId, keepTokenHash);
}

export function readSessionToken(cookieHeader = '') {
  const prefix = `${COOKIE_NAME}=`;
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

export const sessionCookie = (token) => `${COOKIE_NAME}=${token}; ${COOKIE_FLAGS}`;
export const clearedCookie = `${COOKIE_NAME}=; ${COOKIE_FLAGS}; Max-Age=0`;
