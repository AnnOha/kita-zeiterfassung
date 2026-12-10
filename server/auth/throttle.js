import { HttpError } from '../http/errors.js';

const MAX_FAILURES = 5;
const LOCK_MS = 60_000;

// Counts failed password attempts per username. Kept in memory: a restart clears it.
export function createThrottle() {
  const attempts = new Map();
  return {
    assertAllowed(username, now) {
      const { lockedUntil } = attempts.get(username) ?? {};
      if (!lockedUntil) return;
      if (now.getTime() < lockedUntil) {
        throw new HttpError(429, 'Zu viele Versuche. Bitte 60 Sekunden warten.');
      }
      attempts.delete(username);
    },
    recordFailure(username, now) {
      const count = (attempts.get(username)?.count ?? 0) + 1;
      const lockedUntil = count >= MAX_FAILURES ? now.getTime() + LOCK_MS : null;
      attempts.set(username, { count, lockedUntil });
    },
    reset(username) {
      attempts.delete(username);
    },
  };
}
