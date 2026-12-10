import { canEdit, leitung, timeKeepers } from '../auth/access.js';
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

function createEntry({ db, params, body, actor, now }) {
  const { id: userId } = requireTimeKeeper(db, params.id);
  const fields = workEntry(body);
  return { body: { entry: addWorkEntry(db, { actorId: actor.id, userId, fields, now }) } };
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

function update({ db, params, body, actor, now }) {
  const { userId, entry: before } = requireEditableEntry(db, actor, params.entryId);
  if (before.type !== 'work') {
    throw new HttpError(400, 'Nur Arbeitszeiten können bearbeitet werden.');
  }
  const fields = workEntry(body);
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
