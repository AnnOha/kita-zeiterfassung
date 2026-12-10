import { hashPassword } from '../auth/passwords.js';
import { deleteUserSessions } from '../auth/sessions.js';
import { transaction } from '../db.js';
import { HttpError } from '../http/errors.js';
import { listRules, pullFirstRuleBack, saveRule } from '../store/schedules.js';
import {
  countActiveLeitung, findCredentials, findEndDate, findUser, insertUser, setEndDate,
  setPasswordHash, updateUser,
} from '../store/users.js';

export function requireUser(db, id) {
  const user = findUser(db, id);
  if (!user) throw new HttpError(404, 'Diese Person gibt es nicht.');
  return user;
}

// The "person" the calculation functions work on.
export const loadPerson = (db, user) => ({
  ...user,
  endDate: findEndDate(db, user.id),
  rules: listRules(db, user.id),
});

function assertUsernameFree(db, username, ownId) {
  const existing = findCredentials(db, username);
  if (existing && existing.id !== ownId) {
    throw new HttpError(409, 'Dieser Benutzername ist bereits vergeben.');
  }
}

// account: the result of validate.newUser()
export function createAccount(db, { password, days, ...user }) {
  assertUsernameFree(db, user.username);
  return transaction(db, () => {
    const id = insertUser(db, user, hashPassword(password));
    saveRule(db, id, { validFrom: user.startDate, days });
    return findUser(db, id);
  });
}

function assertLeitungRemains(db, before, after) {
  const wasLeitung = before.role === 'leitung' && before.active;
  const staysLeitung = after.role === 'leitung' && after.active;
  if (wasLeitung && !staysLeitung && countActiveLeitung(db) === 1) {
    throw new HttpError(409,
      'Die letzte aktive Leitung kann nicht deaktiviert oder herabgestuft werden.');
  }
}

// A deactivated account loses all sessions; a new password ends all but the one making the change.
// today is needed when changes contain active.
export function updateAccount(db, user, changes, { currentTokenHash, today } = {}) {
  const { password, ...fields } = changes;
  const updated = { ...user, ...fields };
  assertUsernameFree(db, updated.username, user.id);
  assertLeitungRemains(db, user, updated);
  return transaction(db, () => {
    updateUser(db, updated);
    if (updated.active !== user.active) setEndDate(db, user.id, updated.active ? null : today);
    if (changes.startDate) pullFirstRuleBack(db, user.id, changes.startDate);
    if (password) {
      setPasswordHash(db, user.id, hashPassword(password));
      deleteUserSessions(db, user.id, currentTokenHash);
    }
    if (!updated.active) deleteUserSessions(db, user.id);
    return findUser(db, user.id);
  });
}
