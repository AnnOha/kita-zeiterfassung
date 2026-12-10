// Every change to an entry is written together with its audit record, in one transaction.
import { eachDay } from '../calc/dates.js';
import { holidayName } from '../calc/holidays.js';
import { employmentGap, ruleTimes } from '../calc/schedule.js';
import { transaction } from '../db.js';
import { HttpError } from '../http/errors.js';
import { recordChange } from '../store/audit.js';
import {
  insertEntry, listEntries, listEntriesOn, markDeleted, updateEntry,
} from '../store/entries.js';

function assertFits(db, userId, { date, start, end }, ownId) {
  const others = listEntriesOn(db, userId, date).filter((entry) => entry.id !== ownId);
  if (others.some((entry) => entry.type === 'vacation')) {
    throw new HttpError(409, 'An diesem Tag ist Urlaub eingetragen.', 'date');
  }
  const clash = others.find(
    (entry) => entry.type === 'work' && start < entry.end && entry.start < end,
  );
  if (clash) {
    throw new HttpError(409,
      `Beginn: Die Zeit überschneidet sich mit dem Eintrag ${clash.start}–${clash.end} Uhr.`,
      'start');
  }
}

export function addWorkEntry(db, { actorId, userId, fields, now }) {
  return transaction(db, () => {
    assertFits(db, userId, fields);
    const entry = insertEntry(db, userId, { ...fields, type: 'work' });
    recordChange(db, { at: now, actorId, userId, before: null, after: entry });
    return entry;
  });
}

export function changeWorkEntry(db, { actorId, userId, before, fields, now }) {
  return transaction(db, () => {
    assertFits(db, userId, fields, before.id);
    const entry = updateEntry(db, before.id, fields);
    recordChange(db, { at: now, actorId, userId, before, after: entry });
    return entry;
  });
}

export function removeEntry(db, { actorId, userId, before, now }) {
  transaction(db, () => {
    markDeleted(db, before.id, now);
    recordChange(db, { at: now, actorId, userId, before, after: null });
  });
}

function skipReason(type, holiday, existing) {
  const has = (wanted) => existing.some((entry) => entry.type === wanted);
  if (holiday) return `Feiertag: ${holiday}`;
  if (has('vacation')) return 'Urlaub ist bereits eingetragen';
  if (has('sick')) return 'Krankheit ist bereits eingetragen';
  if (type === 'vacation' && has('work')) return 'Arbeitszeit ist eingetragen';
  return null;
}

// Books vacation or sick days for several people. Days off are passed over silently;
// working days that cannot be booked, also those outside the employment, are listed in skipped.
export function bookAbsence(db, { actorId, people, type, from, to, note, state, now }) {
  return transaction(db, () => {
    let created = 0;
    const skipped = [];
    for (const person of people) {
      const byDate = Map.groupBy(listEntries(db, person.id), (entry) => entry.date);
      for (const date of eachDay(from, to).filter((day) => ruleTimes(person, day))) {
        const reason = employmentGap(person, date)
          ?? skipReason(type, holidayName(date, state), byDate.get(date) ?? []);
        if (reason) {
          skipped.push({ userId: person.id, date, reason });
          continue;
        }
        const entry = insertEntry(db, person.id,
          { date, type, start: null, end: null, breakMin: 0, note });
        recordChange(db, { at: now, actorId, userId: person.id, before: null, after: entry });
        created += 1;
      }
    }
    return { created, skipped };
  });
}
