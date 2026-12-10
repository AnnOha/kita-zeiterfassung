import { PUBLIC, signedIn } from '../auth/access.js';
import { verifyPassword } from '../auth/passwords.js';
import {
  clearedCookie, createSession, deleteSession, sessionCookie,
} from '../auth/sessions.js';
import { HttpError } from '../http/errors.js';
import { route } from '../http/router.js';
import { assertCurrentPassword, updateAccount } from '../services/accounts.js';
import { findCredentials, findUser } from '../store/users.js';
import { newPassword, normalizeUsername } from '../validate.js';

function login({ db, body, now, throttle }) {
  const username = normalizeUsername(body.username);
  const incomplete = (field) =>
    new HttpError(400, 'Bitte Benutzername und Passwort eingeben.', field);
  if (!username || username.length > 40) throw incomplete('username');
  if (typeof body.password !== 'string') throw incomplete('password');
  throttle.assertAllowed(username, now);
  const account = findCredentials(db, username);
  const matches = verifyPassword(body.password, account?.passwordHash);
  if (!matches || !account?.active) {
    throttle.recordFailure(username, now);
    throw new HttpError(401, 'Benutzername oder Passwort stimmt nicht.', undefined,
      { code: 'unauthenticated' });
  }
  throttle.reset(username);
  const token = createSession(db, account.id, now);
  return { body: { user: findUser(db, account.id) }, cookie: sessionCookie(token) };
}

function logout({ db, session }) {
  deleteSession(db, session.tokenHash);
  return { cookie: clearedCookie };
}

function changePassword(context) {
  const { db, body, actor, session, now } = context;
  assertCurrentPassword(context, body.currentPassword);
  const password = newPassword(body.newPassword, 'newPassword');
  const options = { actor, currentTokenHash: session.tokenHash, today: context.today, now };
  updateAccount(db, actor, { password }, options);
  return {};
}

export const sessionRoutes = [
  route('POST', '/api/login', PUBLIC, login),
  route('POST', '/api/logout', signedIn, logout),
  route('GET', '/api/me', signedIn, ({ actor }) => ({ body: { user: actor } })),
  route('POST', '/api/password', signedIn, changePassword),
];
