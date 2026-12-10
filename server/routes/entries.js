import { canEdit, leitung, timeKeepers } from '../auth/access.js';
import { employmentGap } from '../calc/schedule.js';
import { HttpError } from '../http/errors.js';
import { route } from '../http/router.js';
import { loadPerson, requireUser } from '../services/accounts.js';
import { addWorkEntry, bookAbsence, changeWorkEntry, removeEntry } from '../services/bookings.js';
import { findEntry } from '../store/entries.js';
import { listUsers } from '../store/users.js';
import { absenceType, period, workEntry } from '../validate.js';

function requireTimeKeeper(db, userId) {
  const user = requireUser(db, userId);
  if (user.role === 'traeger') {
    throw new HttpError(400, 'Für Träger-Konten werden keine Zeiten erfasst.');
  }
  return user;
}

// Someone else's entry is reported as missing, so its existence is not revealed.
function requireEditableEntry(db, actor, entryId) {
  const found = findEntry(db, entryId);
  if (!found || !canEdit(actor, found.userId)) {
    throw new HttpError(404, 'Diesen Eintrag gibt es nicht.');
  }
  return found;
}

const GAP_MESSAGES = {
  'vor Beginn': 'Datum: Der Tag liegt vor dem Beginn.',
  'nach Ende': 'Datum: Der Tag liegt nach dem letzten Arbeitstag.',
};

// Work can only be recorded for days that have begun and on which the person is employed.
function assertWorkDay(db, user, date, today) {
  if (date > today) {
    throw new HttpError(400, 'Datum: Arbeitszeiten erst ab dem Tag selbst eintragen.', 'date');
  }
  const gap = employmentGap(loadPerson(db, user), date);
  if (gap) throw new HttpError(400, GAP_MESSAGES[gap], 'date');
}

function createEntry({ db, params, body, actor, now, today }) {
  const user = requireTimeKeeper(db, params.id);
  const fields = workEntry(body);
  assertWorkDay(db, user, fields.date, today);
  const entry = addWorkEntry(db, { actorId: actor.id, userId: user.id, fields, now });
  return { body: { entry } };
}

function createAbsences({ db, params, body, actor, now, state }) {
  const person = loadPerson(db, requireTimeKeeper(db, params.id));
  const { created, skipped } = bookAbsence(db, {
    ...period(body), type: absenceType(body.type), actorId: actor.id, people: [person], state, now,
  });
  return { body: { created, skipped: skipped.map(({ date, reason }) => ({ date, reason })) } };
}

function createClosure({ db, body, actor, now, state }) {
  const people = listUsers(db)
    .filter((user) => user.active && user.role !== 'traeger')
    .map((user) => loadPerson(db, user));
  const result = bookAbsence(db, {
    ...period(body), type: 'vacation', actorId: actor.id, people, state, now,
  });
  return { body: result };
}

const unchanged = (before, fields) =>
  Object.keys(fields).every((key) => fields[key] === before[key]);

function update({ db, params, body, actor, now, today }) {
  const { userId, entry: before } = requireEditableEntry(db, actor, params.entryId);
  if (before.type !== 'work') {
    throw new HttpError(400, 'Nur Arbeitszeiten können bearbeitet werden.');
  }
  const fields = workEntry(body);
  if (unchanged(before, fields)) return { body: { entry: before } };
  assertWorkDay(db, requireUser(db, userId), fields.date, today);
  const entry = changeWorkEntry(db, { actorId: actor.id, userId, before, fields, now });
  return { body: { entry } };
}

function remove({ db, params, actor, now }) {
  const { userId, entry: before } = requireEditableEntry(db, actor, params.entryId);
  removeEntry(db, { actorId: actor.id, userId, before, now });
  return {};
}

export const entryRoutes = [
  route('POST', '/api/users/:id/entries', canEdit, createEntry),
  route('POST', '/api/users/:id/absences', canEdit, createAbsences),
  route('PUT', '/api/entries/:entryId', timeKeepers, update),
  route('DELETE', '/api/entries/:entryId', timeKeepers, remove),
  route('POST', '/api/closures', leitung, createClosure),
];
