import { hashPassword, verifyPassword } from '../auth/passwords.js';
import { endUserSessions } from '../auth/sessions.js';
import { addDays } from '../calc/dates.js';
import { transaction } from '../db.js';
import { HttpError } from '../http/errors.js';
import { recordAccountChange } from '../store/audit.js';
import { firstEntryDate } from '../store/entries.js';
import { listRules, pullFirstRuleBack, saveRule } from '../store/schedules.js';
import {
  countActiveLeitung, findCredentials, findUser, insertInactivePeriod, insertUser,
  listInactivePeriods, setPasswordHash, updateUser,
} from '../store/users.js';

const LOGGED_FIELDS = [
  'username', 'displayName', 'role', 'active', 'vacationDays', 'startDate', 'endDate',
  'openingBalanceMin',
];

export function requireUser(db, id) {
  const user = findUser(db, id);
  if (!user) throw new HttpError(404, 'Diese Person gibt es nicht.');
  return user;
}

// The "person" the calculation functions work on.
export const loadPerson = (db, user) => ({
  ...user,
  inactive: listInactivePeriods(db, user.id),
  rules: listRules(db, user.id),
});

// Throttled like the login: an unattended session must not allow guessing the password.
export function assertCurrentPassword({ db, actor, now, throttle }, currentPassword) {
  if (typeof currentPassword !== 'string' || currentPassword === '') {
    throw new HttpError(400, 'Bitte das aktuelle Passwort eingeben.', 'currentPassword');
  }
  throttle.assertAllowed(actor.username, now);
  const { passwordHash } = findCredentials(db, actor.username);
  if (!verifyPassword(currentPassword, passwordHash)) {
    throttle.recordFailure(actor.username, now);
    throw new HttpError(400, 'Das aktuelle Passwort ist falsch.', 'currentPassword');
  }
  throttle.reset(actor.username);
}

function assertUsernameFree(db, username, ownId) {
  const existing = findCredentials(db, username);
  if (existing && existing.id !== ownId) {
    throw new HttpError(409, 'Dieser Benutzername ist bereits vergeben.', 'username');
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

// A startDate after the current endDate starts a new period of employment: user.startDate stays
// the first day ever, and the days in between become an inactive period.
function planChanges(user, fields, today) {
  const updated = { ...user, ...fields };
  if (user.active && !updated.active && fields.endDate === undefined) {
    updated.endDate = user.endDate && user.endDate <= today ? user.endDate : today;
  }
  const periodStart = fields.startDate ?? user.startDate;
  if (!(fields.startDate && user.endDate && fields.startDate > user.endDate)) {
    return { updated, periodStart, gap: null };
  }
  if (!updated.active) {
    throw new HttpError(409,
      'Ein neuer Beginn nach dem Ende ist nur zusammen mit dem Aktivieren möglich.', 'startDate');
  }
  updated.startDate = user.startDate;
  if (fields.endDate === undefined) updated.endDate = null;
  const gap = { from: addDays(user.endDate, 1), to: addDays(fields.startDate, -1) };
  return { updated, periodStart, gap: gap.from <= gap.to ? gap : null };
}

function assertFitsEntries(db, user, updated) {
  const first = firstEntryDate(db, user.id);
  if (first && updated.role === 'traeger' && user.role !== 'traeger') {
    throw new HttpError(409,
      'Für diese Person sind schon Zeiten erfasst, sie kann nicht Träger werden.', 'role');
  }
  if (first && updated.startDate > user.startDate && first < updated.startDate) {
    throw new HttpError(409,
      `Beginn: Es gibt schon Einträge ab ${first}. Der Beginn kann nicht danach liegen.`,
      'startDate');
  }
}

// changes: the result of validate.userChanges(). Every changed field is logged.
// A deactivated account loses all sessions; a new password ends all but the one making the change.
// actor: { id, displayName }
export function updateAccount(db, user, changes, { actor, currentTokenHash, today, now }) {
  const { password, ...fields } = changes;
  const { updated, periodStart, gap } = planChanges(user, fields, today);
  if (updated.endDate && updated.endDate < periodStart) {
    throw new HttpError(400, 'Letzter Arbeitstag: Liegt vor dem Beginn.', 'endDate');
  }
  assertUsernameFree(db, updated.username, user.id);
  assertLeitungRemains(db, user, updated);
  assertFitsEntries(db, user, updated);
  return transaction(db, () => {
    const log = (field, before, after) => recordAccountChange(db,
      { at: now, actor, userId: user.id, kind: 'account', field, before, after });
    updateUser(db, updated);
    if (gap) insertInactivePeriod(db, user.id, gap);
    if (fields.startDate) pullFirstRuleBack(db, user.id, updated.startDate);
    if (password) {
      setPasswordHash(db, user.id, hashPassword(password));
      endUserSessions(db, user.id, 'password-changed', now, currentTokenHash);
    }
    if (!updated.active) endUserSessions(db, user.id, 'deactivated', now);
    for (const field of LOGGED_FIELDS) {
      if (user[field] !== updated[field]) log(field, user[field], updated[field]);
    }
    if (gap) log('inactivePeriod', null, gap);
    if (password) log('password', null, null);
    return findUser(db, user.id);
  });
}
