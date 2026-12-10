// Fills a new database with invented test data.
//   npm run seed                          only if there is no database yet
//   npm run seed -- --reset               keeps an existing database under a dated name
//   npm run seed -- --today=YYYY-MM-DD    builds the data as if today were that day (for tests)
import { existsSync, renameSync } from 'node:fs';
import { addDays, eachDay, isDate, localDate, toMinutes, weekdayOf } from './calc/dates.js';
import { holidayName } from './calc/holidays.js';
import { timesOn } from './calc/schedule.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { createAccount, loadPerson } from './services/accounts.js';
import { addWorkEntry, bookAbsence, changeWorkEntry, removeEntry } from './services/bookings.js';
import { listEntriesOn } from './store/entries.js';
import { newUser } from './validate.js';

// Password of every demo account. For test data only.
const DEMO_PASSWORD = 'Sonnenschein-Test';

// The data starts on the first day of the month this many months before the current one.
const MONTHS_OF_HISTORY = 3;

const week = (start, end, weekdays = [1, 2, 3, 4, 5]) =>
  weekdays.map((weekday) => ({ weekday, start, end }));

// Each plan describes the past of one person in working days (scheduled, not a holiday):
//   vacation, sick   { from, days }: `days` working days, starting with working day number
//                    `from` of the data (0 = the first working day)
//   emptyDaysAgo     working days without any entry, counted back from the latest working day
//                    (0 = the latest one)
//   recordsToday     whether today, if it is a working day, already has an entry
const ACCOUNTS = [
  {
    username: 'leitung', displayName: 'Sabine Berger', role: 'leitung',
    vacationDays: 30, openingBalanceMin: 120, days: week('08:00', '16:30'),
    plan: { vacation: { from: 12, days: 3 }, recordsToday: true },
  },
  {
    username: 'traeger', displayName: 'Thomas Reinholt', role: 'traeger',
    vacationDays: 0, openingBalanceMin: 0, days: [],
  },
  {
    username: 'anna', displayName: 'Anna Lindner', role: 'mitarbeiter',
    vacationDays: 30, openingBalanceMin: 300, days: week('07:00', '15:30'),
    plan: { vacation: { from: 20, days: 5 }, sick: { from: 44, days: 2 }, recordsToday: true },
  },
  {
    username: 'mehmet', displayName: 'Mehmet Kaya', role: 'mitarbeiter',
    vacationDays: 30, openingBalanceMin: -90, days: week('08:30', '16:30'),
    plan: { vacation: { from: 10, days: 2 }, sick: { from: 33, days: 2 }, emptyDaysAgo: [3] },
  },
  {
    username: 'julia', displayName: 'Julia Sommer', role: 'mitarbeiter',
    vacationDays: 24, openingBalanceMin: 0, days: week('08:00', '14:00', [1, 2, 3, 4]),
    plan: { vacation: { from: 28, days: 2 }, sick: { from: 40, days: 1 } },
  },
];

// Single events after the plans, each on the working day that many working days before the
// latest one. They must be days on which the person worked.
const ANNA_WENT_HOME_ILL = 7;
const JULIA_PARENT_MEETING = 2;
const MEHMET_LATE_PICKUP = 8;
const MEHMET_BOOKED_BY_MISTAKE = 5;

// Anna's next vacation: this many working days, starting two weeks from today.
const ANNA_UPCOMING_VACATION = { weeksAhead: 2, days: 3 };

// Minutes added to the scheduled end, repeating: mostly punctual, some overtime, some short days.
const EXTRA_MINUTES = [0, 0, 20, 0, -45, 0, 0, 35, 0, 0, -15, 60, 0];

// Every seventh working day the break is not entered, so that the automatic deduction is visible.
const forgetsBreak = (workingDayIndex) => workingDayIndex % 7 === 3;

// The team meeting takes place in the evening of the first Wednesday of each month.
const isFirstWednesday = (date) => weekdayOf(date) === 3 && Number(date.slice(8, 10)) <= 7;

const pad = (value) => String(value).padStart(2, '0');

// YYYYMMDD-HHMMSS in local time.
function timestamp(instant) {
  const date = [instant.getFullYear(), instant.getMonth() + 1, instant.getDate()].map(pad).join('');
  const time = [instant.getHours(), instant.getMinutes(), instant.getSeconds()].map(pad).join('');
  return `${date}-${time}`;
}

// SQLite keeps unsaved changes next to the database; they belong to it and move along.
const COMPANION_SUFFIXES = ['-wal', '-shm', '-journal'];

// Renames the database and its companion files to kita.db.<YYYYMMDD-HHMMSS>.bak (plus suffix).
// Either all files move or none does. Returns the new path of the database.
function moveAside(path) {
  let backup = `${path}.${timestamp(new Date())}.bak`;
  for (let attempt = 2; existsSync(backup); attempt += 1) {
    backup = `${path}.${timestamp(new Date())}-${attempt}.bak`;
  }
  const moves = ['', ...COMPANION_SUFFIXES]
    .filter((suffix) => existsSync(path + suffix))
    .map((suffix) => [path + suffix, backup + suffix]);
  const done = [];
  try {
    for (const [from, to] of moves) {
      renameSync(from, to);
      done.push([from, to]);
    }
  } catch (error) {
    for (const [from, to] of done.reverse()) renameSync(to, from);
    throw error;
  }
  return backup;
}

function todayOption() {
  const option = process.argv.find((arg) => arg.startsWith('--today='));
  if (!option) return null;
  const value = option.slice('--today='.length);
  if (!isDate(value)) {
    console.error(`Ungültiges Datum bei --today: ${value} (erwartet JJJJ-MM-TT)`);
    process.exit(1);
  }
  return value;
}

const { state, dbPath } = loadConfig();
const fixedToday = todayOption();

if (existsSync(dbPath)) {
  if (!process.argv.includes('--reset')) {
    console.error(`Es gibt bereits eine Datenbank: ${dbPath}`);
    console.error('Zum Ersetzen durch Testdaten (die alte Datei wird aufbewahrt): '
      + 'npm run seed -- --reset');
    process.exit(1);
  }
  let backup;
  try {
    backup = moveAside(dbPath);
  } catch (error) {
    console.error(`Die vorhandene Datenbank konnte nicht umbenannt werden: ${error.message}`);
    console.error('Läuft der Server noch? Es wurde nichts verändert.');
    process.exit(1);
  }
  console.log(`Die bisherige Datenbank wurde aufbewahrt: ${backup}`);
}

const db = openDatabase(dbPath);
const now = fixedToday ? new Date(`${fixedToday}T12:00`) : new Date();
const today = localDate(now);
const [year, month] = today.split('-').map(Number);
const startDate = localDate(new Date(year, month - 1 - MONTHS_OF_HISTORY, 1));

const clock = (minutes) => [Math.floor(minutes / 60), minutes % 60].map(pad).join(':');

// Time stamp for the history: the evening of a day, but never in the future.
function evening(date, daysLater = 0) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Math.min(new Date(y, m - 1, d + daysLater, 18, 0), now));
}

const isWorkingDay = (person) => (date) => timesOn(person, date) && !holidayName(date, state);

// workingDays is in date order; 0 picks the latest one.
const workingDaysAgo = (workingDays, count) => workingDays[workingDays.length - 1 - count];

const stretch = (workingDays, run) =>
  (run ? workingDays.slice(run.from, run.from + run.days) : []);

// Vacation is applied for two weeks ahead, sickness is reported on the day.
function absence(person, type, dates) {
  if (dates.length === 0) return;
  bookAbsence(db, {
    actorId: person.id, people: [person], type, from: dates[0], to: dates.at(-1),
    note: '', state, now: evening(dates[0], type === 'vacation' ? -14 : 0),
  });
}

function work(person, fields) {
  addWorkEntry(db, {
    actorId: person.id, userId: person.id, fields, now: evening(fields.date),
  });
}

function correct(person, date, actor, changes) {
  const before = listEntriesOn(db, person.id, date).find((entry) => entry.type === 'work');
  if (!before) throw new Error(`Seed: ${person.username} hat am ${date} nicht gearbeitet.`);
  changeWorkEntry(db, {
    actorId: actor.id, userId: person.id, before, fields: { ...before, ...changes },
    now: evening(date, 1),
  });
}

function recordPastMonths(person, { vacation, sick, emptyDaysAgo = [], recordsToday = false }) {
  const days = eachDay(startDate, today).filter(isWorkingDay(person));
  const vacationDays = stretch(days, vacation);
  const sickDays = stretch(days, sick);
  absence(person, 'vacation', vacationDays);
  absence(person, 'sick', sickDays);

  const emptyDays = emptyDaysAgo.map((count) => workingDaysAgo(days, count));
  const without = new Set([...vacationDays, ...sickDays, ...emptyDays]);
  days.forEach((date, index) => {
    if (without.has(date) || (date === today && !recordsToday)) return;
    const { start, end } = timesOn(person, date);
    const finish = clock(toMinutes(end) + EXTRA_MINUTES[index % EXTRA_MINUTES.length]);
    const long = toMinutes(finish) - toMinutes(start) > 360;
    const breakMin = long && !forgetsBreak(index) ? 30 : 0;
    work(person, { date, start, end: finish, breakMin, note: '' });
    if (isFirstWednesday(date)) {
      work(person, {
        date, start: '18:00', end: '19:30', breakMin: 0, note: 'Dienstbesprechung',
      });
    }
  });
  return days;
}

const people = {};
const workingDays = {};
for (const { plan, ...account } of ACCOUNTS) {
  const user = createAccount(db, newUser({ ...account, password: DEMO_PASSWORD, startDate }));
  people[user.username] = loadPerson(db, user);
  if (plan) workingDays[user.username] = recordPastMonths(people[user.username], plan);
}

const { leitung, anna, mehmet, julia } = people;

// Anna went home ill: shorter working time plus a sick day.
const illDay = workingDaysAgo(workingDays.anna, ANNA_WENT_HOME_ILL);
correct(anna, illDay, anna, { end: '10:00', breakMin: 0, note: 'krank nach Hause gegangen' });
absence(anna, 'sick', [illDay]);

// The Leitung corrects Julia's entry; Mehmet corrects his own.
correct(julia, workingDaysAgo(workingDays.julia, JULIA_PARENT_MEETING), leitung,
  { end: '15:15', note: 'Elterngespräch' });
correct(mehmet, workingDaysAgo(workingDays.mehmet, MEHMET_LATE_PICKUP), mehmet,
  { end: '17:15', note: 'Abholung verspätet' });

// An entry booked by mistake and deleted the next day.
const mistake = workingDaysAgo(workingDays.mehmet, MEHMET_BOOKED_BY_MISTAKE);
const wrong = addWorkEntry(db, {
  actorId: leitung.id,
  userId: mehmet.id,
  fields: { date: mistake, start: '20:00', end: '21:00', breakMin: 0, note: '' },
  now: evening(mistake),
});
removeEntry(db, {
  actorId: leitung.id, userId: mehmet.id, before: wrong, now: evening(mistake, 1),
});

const vacationStart = addDays(today, 7 * ANNA_UPCOMING_VACATION.weeksAhead);
const upcoming = eachDay(vacationStart, addDays(vacationStart, 31))
  .filter(isWorkingDay(anna))
  .slice(0, ANNA_UPCOMING_VACATION.days);
absence(anna, 'vacation', upcoming);

db.close();
console.log(`Testdaten ab ${startDate} angelegt in ${dbPath}`);
console.log(`Konten: ${ACCOUNTS.map((account) => account.username).join(', ')}`);
console.log(`Passwort für alle Testkonten: ${DEMO_PASSWORD}`);
