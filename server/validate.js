import { countDays, isDate, isMonth, isTime, toMinutes } from './calc/dates.js';
import { HttpError } from './http/errors.js';

const ROLES = ['mitarbeiter', 'leitung', 'traeger'];
const MAX_PERIOD_DAYS = 62;

function check(condition, message) {
  if (!condition) throw new HttpError(400, message);
}

export function date(value, label = 'Datum') {
  check(isDate(value), `${label}: Bitte ein gültiges Datum angeben.`);
  return value;
}

export function month(value) {
  check(isMonth(value), 'Bitte einen gültigen Monat angeben (JJJJ-MM).');
  return value;
}

function integer(value, label, min, max) {
  check(Number.isInteger(value) && value >= min && value <= max,
    `${label}: Bitte eine ganze Zahl von ${min} bis ${max} angeben.`);
  return value;
}

function checkTimeSpan(start, end) {
  check(isTime(start), 'Beginn: Bitte eine Uhrzeit im Format HH:MM angeben.');
  check(isTime(end), 'Ende: Bitte eine Uhrzeit im Format HH:MM angeben.');
  check(end > start, 'Das Ende muss nach dem Beginn liegen.');
}

function note(value) {
  const text = value ?? '';
  check(typeof text === 'string' && text.length <= 200,
    'Die Notiz darf höchstens 200 Zeichen lang sein.');
  return text.trim();
}

export function workEntry(body) {
  const day = date(body.date);
  checkTimeSpan(body.start, body.end);
  const duration = toMinutes(body.end) - toMinutes(body.start);
  const breakMin = integer(body.breakMin ?? 0, 'Pause in Minuten', 0, duration - 1);
  return { date: day, start: body.start, end: body.end, breakMin, note: note(body.note) };
}

export function period(body) {
  const from = date(body.from, 'Von');
  const to = date(body.to, 'Bis');
  check(from <= to, 'Das Ende des Zeitraums liegt vor dem Beginn.');
  check(countDays(from, to) <= MAX_PERIOD_DAYS,
    `Ein Zeitraum darf höchstens ${MAX_PERIOD_DAYS} Tage lang sein.`);
  return { from, to, note: note(body.note) };
}

export function absenceType(value) {
  check(value === 'vacation' || value === 'sick', 'Art: Bitte Urlaub oder Krank wählen.');
  return value;
}

// Usernames are stored in this form, which makes them unique regardless of upper and lower case.
export function normalizeUsername(value) {
  return typeof value === 'string' ? value.normalize('NFC').trim().toLowerCase() : '';
}

function username(value) {
  const name = normalizeUsername(value);
  check(/^[\p{L}\p{N}._-]{2,40}$/u.test(name),
    'Benutzername: 2 bis 40 Zeichen, nur Buchstaben, Ziffern, Punkt, Binde- und Unterstrich.');
  return name;
}

function displayName(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  check(name.length >= 1 && name.length <= 80, 'Name: Bitte 1 bis 80 Zeichen angeben.');
  return name;
}

export function newPassword(value) {
  check(typeof value === 'string' && value.length >= 10 && value.length <= 200,
    'Das Passwort muss 10 bis 200 Zeichen lang sein.');
  return value;
}

function role(value) {
  check(ROLES.includes(value), 'Rolle: Bitte eine gültige Rolle wählen.');
  return value;
}

function active(value) {
  check(typeof value === 'boolean', 'Aktiv: Bitte ja oder nein angeben.');
  return value;
}

export function scheduleDays(value) {
  check(Array.isArray(value), 'Arbeitszeiten: Bitte eine Liste der Wochentage angeben.');
  const byWeekday = new Map();
  for (const day of value) {
    const weekday = day?.weekday;
    check(Number.isInteger(weekday) && weekday >= 1 && weekday <= 7 && !byWeekday.has(weekday),
      'Arbeitszeiten: Jeder Wochentag (1 bis 7) darf nur einmal vorkommen.');
    const start = day.start ?? null;
    const end = day.end ?? null;
    if (start !== null || end !== null) checkTimeSpan(start, end);
    byWeekday.set(weekday, { weekday, start, end });
  }
  return [1, 2, 3, 4, 5, 6, 7].map(
    (weekday) => byWeekday.get(weekday) ?? { weekday, start: null, end: null },
  );
}

const USER_FIELDS = {
  username,
  displayName,
  role,
  password: newPassword,
  vacationDays: (value) => integer(value, 'Urlaubstage', 0, 366),
  startDate: (value) => date(value, 'Startdatum'),
  openingBalanceMin: (value) => integer(value, 'Anfangsstand in Minuten', -600_000, 600_000),
  active,
};

export function newUser(body, today) {
  const input = { openingBalanceMin: 0, ...body };
  // A Träger records no times and needs no start date.
  if (input.role === 'traeger' && !input.startDate) input.startDate = today;
  const fields = Object.keys(USER_FIELDS).filter((field) => field !== 'active');
  const user = Object.fromEntries(
    fields.map((field) => [field, USER_FIELDS[field](input[field])]),
  );
  return { ...user, days: scheduleDays(input.days ?? []) };
}

export function userChanges(body) {
  return Object.fromEntries(Object.entries(USER_FIELDS)
    .filter(([field]) => body[field] !== undefined)
    .map(([field, parse]) => [field, parse(body[field])]));
}
