// Fills a new database with invented test data. npm run seed -- --reset replaces an existing one.
import { existsSync, rmSync } from 'node:fs';
import { addDays, eachDay, localDate, toMinutes, weekdayOf } from './calc/dates.js';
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

const week = (start, end, weekdays = [1, 2, 3, 4, 5]) =>
  weekdays.map((weekday) => ({ weekday, start, end }));

// vacation and sick are slices of the person's working days since the start of the data;
// missing lists days without any entry, counted from the end.
const ACCOUNTS = [
  {
    username: 'leitung', displayName: 'Sabine Berger', role: 'leitung',
    vacationDays: 30, openingBalanceMin: 120, days: week('08:00', '16:30'),
    plan: { vacation: [12, 15], recordsToday: true },
  },
  {
    username: 'traeger', displayName: 'Thomas Reinholt', role: 'traeger',
    vacationDays: 0, openingBalanceMin: 0, days: [],
  },
  {
    username: 'anna', displayName: 'Anna Lindner', role: 'mitarbeiter',
    vacationDays: 30, openingBalanceMin: 300, days: week('07:00', '15:30'),
    plan: { vacation: [20, 25], sick: [44, 46], recordsToday: true },
  },
  {
    username: 'mehmet', displayName: 'Mehmet Kaya', role: 'mitarbeiter',
    vacationDays: 30, openingBalanceMin: -90, days: week('08:30', '16:30'),
    plan: { vacation: [10, 12], sick: [33, 35], missing: [-4] },
  },
  {
    username: 'julia', displayName: 'Julia Sommer', role: 'mitarbeiter',
    vacationDays: 24, openingBalanceMin: 0, days: week('08:00', '14:00', [1, 2, 3, 4]),
    plan: { vacation: [28, 30], sick: [40, 41] },
  },
];

// Minutes added to the scheduled end, repeating: mostly punctual, some overtime, some short days.
const EXTRA_MINUTES = [0, 0, 20, 0, -45, 0, 0, 35, 0, 0, -15, 60, 0];

const { state, dbPath } = loadConfig();

if (existsSync(dbPath)) {
  if (!process.argv.includes('--reset')) {
    console.error(`Es gibt bereits eine Datenbank: ${dbPath}`);
    console.error('Zum Überschreiben mit Testdaten: npm run seed -- --reset');
    process.exit(1);
  }
  // A leftover journal would be applied to the new database.
  for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(dbPath + suffix, { force: true });
}

const db = openDatabase(dbPath);
const now = new Date();
const today = localDate(now);
const [year, month] = today.split('-').map(Number);
const startDate = localDate(new Date(year, month - 4, 1));

const clock = (minutes) => [Math.floor(minutes / 60), minutes % 60]
  .map((part) => String(part).padStart(2, '0')).join(':');

// Time stamp for the history: the evening of a day, but never in the future.
function evening(date, daysLater = 0) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Math.min(new Date(y, m - 1, d + daysLater, 18, 0), now));
}

const isWorkingDay = (person) => (date) => timesOn(person, date) && !holidayName(date, state);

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

const workOn = (person, date) =>
  listEntriesOn(db, person.id, date).find((entry) => entry.type === 'work');

function correct(person, date, actor, changes) {
  const before = workOn(person, date);
  changeWorkEntry(db, {
    actorId: actor.id, userId: person.id, before, fields: { ...before, ...changes },
    now: evening(date, 1),
  });
}

function recordPastMonths(person, { vacation, sick = [0, 0], missing = [], recordsToday }) {
  const days = eachDay(startDate, today).filter(isWorkingDay(person));
  const vacationDays = days.slice(...vacation);
  const sickDays = days.slice(...sick);
  absence(person, 'vacation', vacationDays);
  absence(person, 'sick', sickDays);

  const without = new Set([...vacationDays, ...sickDays, ...missing.map((i) => days.at(i))]);
  days.forEach((date, index) => {
    if (without.has(date) || (date === today && !recordsToday)) return;
    const { start, end } = timesOn(person, date);
    const finish = clock(toMinutes(end) + EXTRA_MINUTES[index % EXTRA_MINUTES.length]);
    const long = toMinutes(finish) - toMinutes(start) > 360;
    // Now and then no break is entered, so that the automatic deduction is visible.
    const breakMin = long && index % 7 !== 3 ? 30 : 0;
    work(person, { date, start, end: finish, breakMin, note: '' });
    const firstWednesday = weekdayOf(date) === 3 && date.slice(8) <= '07';
    if (firstWednesday) {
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
const illDay = workingDays.anna.at(-8);
correct(anna, illDay, anna, { end: '10:00', breakMin: 0, note: 'krank nach Hause gegangen' });
absence(anna, 'sick', [illDay]);

correct(julia, workingDays.julia.at(-3), leitung, { end: '15:15', note: 'Elterngespräch' });
correct(mehmet, workingDays.mehmet.at(-9), mehmet, { end: '17:15', note: 'Abholung verspätet' });

// An entry booked by mistake and deleted the next day.
const mistake = workingDays.mehmet.at(-6);
const wrong = addWorkEntry(db, {
  actorId: leitung.id,
  userId: mehmet.id,
  fields: { date: mistake, start: '20:00', end: '21:00', breakMin: 0, note: '' },
  now: evening(mistake),
});
removeEntry(db, {
  actorId: leitung.id, userId: mehmet.id, before: wrong, now: evening(mistake, 1),
});

const upcoming = eachDay(addDays(today, 14), addDays(today, 40))
  .filter(isWorkingDay(anna))
  .slice(0, 3);
absence(anna, 'vacation', upcoming);

db.close();
console.log(`Testdaten ab ${startDate} angelegt in ${dbPath}`);
console.log(`Konten: ${ACCOUNTS.map((account) => account.username).join(', ')}`);
console.log(`Passwort für alle Testkonten: ${DEMO_PASSWORD}`);
