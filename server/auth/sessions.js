import { createHash, randomBytes } from 'node:crypto';

const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const ENDED_KEPT_MS = 24 * 60 * 60 * 1000;
const COOKIE_NAME = 'kita_session';
const COOKIE_FLAGS = 'HttpOnly; SameSite=Strict; Path=/';

// Only the hash is stored: a copy of the database does not let anyone take over a session.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// Ended sessions are remembered for a day, so that a 401 can tell the browser why.
function endSessions(db, reason, now, where, ...params) {
  db.prepare(`
    INSERT OR REPLACE INTO ended_sessions (token_hash, reason, ended_at)
    SELECT token_hash, ?, ? FROM sessions WHERE ${where}
  `).run(reason, now.getTime(), ...params);
  db.prepare(`DELETE FROM sessions WHERE ${where}`).run(...params);
}

export function createSession(db, userId, now) {
  const token = randomBytes(32).toString('base64url');
  endSessions(db, 'expired', now, 'last_seen < ?', now.getTime() - IDLE_TIMEOUT_MS);
  db.prepare('DELETE FROM ended_sessions WHERE ended_at < ?').run(now.getTime() - ENDED_KEPT_MS);
  db.prepare('INSERT INTO sessions (token_hash, user_id, last_seen) VALUES (?, ?, ?)')
    .run(hashToken(token), userId, now.getTime());
  return token;
}

// Returns { tokenHash, userId } and restarts the idle timer, or { ended: reason } with reason
// 'expired' | 'deactivated' | 'password-changed' | 'unauthenticated'.
export function resumeSession(db, token, now) {
  const tokenHash = hashToken(token);
  const row = db.prepare('SELECT user_id, last_seen FROM sessions WHERE token_hash = ?')
    .get(tokenHash);
  if (!row) {
    const ended = db.prepare('SELECT reason FROM ended_sessions WHERE token_hash = ?')
      .get(tokenHash);
    return { ended: ended?.reason ?? 'unauthenticated' };
  }
  if (now.getTime() - row.last_seen > IDLE_TIMEOUT_MS) {
    endSessions(db, 'expired', now, 'token_hash = ?', tokenHash);
    return { ended: 'expired' };
  }
  db.prepare('UPDATE sessions SET last_seen = ? WHERE token_hash = ?')
    .run(now.getTime(), tokenHash);
  return { tokenHash, userId: row.user_id };
}

export function deleteSession(db, tokenHash) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

// reason: 'deactivated' | 'password-changed'
export function endUserSessions(db, userId, reason, now, keepTokenHash = '') {
  endSessions(db, reason, now, 'user_id = ? AND token_hash <> ?', userId, keepTokenHash);
}

export function readSessionToken(cookieHeader = '') {
  const prefix = `${COOKIE_NAME}=`;
  const cookie = cookieHeader.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

export const sessionCookie = (token) => `${COOKIE_NAME}=${token}; ${COOKIE_FLAGS}`;
export const clearedCookie = `${COOKIE_NAME}=; ${COOKIE_FLAGS}; Max-Age=0`;
