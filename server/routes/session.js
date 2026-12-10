import { PUBLIC, signedIn } from '../auth/access.js';
import { hashPassword, verifyPassword } from '../auth/passwords.js';
import {
  clearedCookie, createSession, deleteSession, deleteUserSessions, sessionCookie,
} from '../auth/sessions.js';
import { transaction } from '../db.js';
import { HttpError } from '../http/errors.js';
import { route } from '../http/router.js';
import { findCredentials, findUser, setPasswordHash } from '../store/users.js';
import { newPassword, normalizeUsername } from '../validate.js';

function login({ db, body, now, throttle }) {
  const username = normalizeUsername(body.username);
  if (!username || username.length > 40 || typeof body.password !== 'string') {
    throw new HttpError(400, 'Bitte Benutzername und Passwort eingeben.');
  }
  throttle.assertAllowed(username, now);
  const account = findCredentials(db, username);
  const matches = verifyPassword(body.password, account?.passwordHash);
  if (!matches || !account?.active) {
    throttle.recordFailure(username, now);
    throw new HttpError(401, 'Benutzername oder Passwort stimmt nicht.');
  }
  throttle.reset(username);
  const token = createSession(db, account.id, now);
  return { body: { user: findUser(db, account.id) }, cookie: sessionCookie(token) };
}

function logout({ db, session }) {
  deleteSession(db, session.tokenHash);
  return { cookie: clearedCookie };
}

// Throttled like the login: an unattended session must not allow guessing the password.
function changePassword({ db, body, actor, session, now, throttle }) {
  throttle.assertAllowed(actor.username, now);
  const { passwordHash } = findCredentials(db, actor.username);
  if (typeof body.currentPassword !== 'string'
    || !verifyPassword(body.currentPassword, passwordHash)) {
    throttle.recordFailure(actor.username, now);
    throw new HttpError(400, 'Das aktuelle Passwort ist falsch.');
  }
  throttle.reset(actor.username);
  const hash = hashPassword(newPassword(body.newPassword));
  transaction(db, () => {
    setPasswordHash(db, actor.id, hash);
    deleteUserSessions(db, actor.id, session.tokenHash);
  });
  return {};
}

export const sessionRoutes = [
  route('POST', '/api/login', PUBLIC, login),
  route('POST', '/api/logout', signedIn, logout),
  route('GET', '/api/me', signedIn, ({ actor }) => ({ body: { user: actor } })),
  route('POST', '/api/password', signedIn, changePassword),
];
