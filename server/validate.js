import { countDays, isDate, isMonth, isTime, toMinutes } from './calc/dates.js';
import { HttpError } from './http/errors.js';

const ROLES = ['mitarbeiter', 'leitung', 'traeger'];
const MAX_PERIOD_DAYS = 62;

function check(condition, message, field, details) {
  if (!condition) throw new HttpError(400, message, field, details);
}

export function date(value, label = 'Datum', field = 'date') {
  check(isDate(value), `${label}: Bitte ein gültiges Datum angeben.`, field);
  return value;
}

export function month(value) {
  check(isMonth(value), 'Bitte einen gültigen Monat angeben (JJJJ-MM).');
  return value;
}

function integer(value, label, min, max, field) {
  check(Number.isInteger(value) && value >= min && value <= max,
    `${label}: Bitte eine ganze Zahl von ${min} bis ${max} angeben.`, field);
  return value;
}

function checkTimeSpan(start, end, fields = { start: 'start', end: 'end' }, details) {
  check(isTime(start), 'Beginn: Bitte eine Uhrzeit im Format HH:MM angeben.', fields.start, details);
  check(isTime(end), 'Ende: Bitte eine Uhrzeit im Format HH:MM angeben.', fields.end, details);
  check(end > start, 'Das Ende muss nach dem Beginn liegen.', fields.end, details);
}

function note(value) {
  const text = value ?? '';
  check(typeof text === 'string' && text.length <= 200,
    'Die Notiz darf höchstens 200 Zeichen lang sein.', 'note');
  return text.trim();
}

export function workEntry(body) {
  const day = date(body.date);
  checkTimeSpan(body.start, body.end);
  const duration = toMinutes(body.end) - toMinutes(body.start);
  const breakMin = integer(body.breakMin ?? 0, 'Pause in Minuten', 0, duration - 1, 'breakMin');
  return { date: day, start: body.start, end: body.end, breakMin, note: note(body.note) };
}

export function period(body) {
  const from = date(body.from, 'Von', 'from');
  const to = date(body.to, 'Bis', 'to');
  check(from <= to, 'Das Ende des Zeitraums liegt vor dem Beginn.', 'to');
  check(countDays(from, to) <= MAX_PERIOD_DAYS,
    `Ein Zeitraum darf höchstens ${MAX_PERIOD_DAYS} Tage lang sein.`, 'to');
  return { from, to, note: note(body.note) };
}

export function absenceType(value) {
  check(value === 'vacation' || value === 'sick', 'Art: Bitte Urlaub oder Krank wählen.', 'type');
  return value;
}

// Usernames are stored in this form, which makes them unique regardless of upper and lower case.
export function normalizeUsername(value) {
  return typeof value === 'string' ? value.normalize('NFC').trim().toLowerCase() : '';
}

function username(value) {
  const name = normalizeUsername(value);
  check(/^[\p{L}\p{N}._-]{2,40}$/u.test(name),
    'Benutzername: 2 bis 40 Zeichen, nur Buchstaben, Ziffern, Punkt, Binde- und Unterstrich.',
    'username');
  return name;
}

function displayName(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  check(name.length >= 1 && name.length <= 80, 'Name: Bitte 1 bis 80 Zeichen angeben.',
    'displayName');
  return name;
}

export function newPassword(value, field = 'password') {
  check(typeof value === 'string' && value.length >= 10 && value.length <= 200,
    'Das Passwort muss 10 bis 200 Zeichen lang sein.', field);
  return value;
}

function role(value) {
  check(ROLES.includes(value), 'Rolle: Bitte eine gültige Rolle wählen.', 'role');
  return value;
}

function active(value) {
  check(typeof value === 'boolean', 'Aktiv: Bitte ja oder nein angeben.', 'active');
  return value;
}

export function scheduleDays(value) {
  check(Array.isArray(value), 'Arbeitszeiten: Bitte eine Liste der Wochentage angeben.', 'days');
  const byWeekday = new Map();
  for (const day of value) {
    const weekday = day?.weekday;
    check(Number.isInteger(weekday) && weekday >= 1 && weekday <= 7 && !byWeekday.has(weekday),
      'Arbeitszeiten: Jeder Wochentag (1 bis 7) darf nur einmal vorkommen.', 'days');
    const start = day.start ?? null;
    const end = day.end ?? null;
    if (start !== null || end !== null) {
      checkTimeSpan(start, end, { start: 'days', end: 'days' }, { weekday });
    }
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
  vacationDays: (value) => integer(value, 'Urlaubstage', 0, 366, 'vacationDays'),
  startDate: (value) => date(value, 'Beginn', 'startDate'),
  openingBalanceMin: (value) =>
    integer(value, 'Stundenstand in Minuten', -600_000, 600_000, 'openingBalanceMin'),
  active,
};

const CHANGE_FIELDS = {
  ...USER_FIELDS,
  endDate: (value) => (value === null ? null : date(value, 'Letzter Arbeitstag', 'endDate')),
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

// currentPassword is allowed in the request but checked by the route, so it is not returned.
export function userChanges(body) {
  const unknown = Object.keys(body)
    .find((field) => !Object.hasOwn(CHANGE_FIELDS, field) && field !== 'currentPassword');
  check(!unknown, `Das Feld ${unknown} kann nicht geändert werden.`, unknown);
  return Object.fromEntries(Object.entries(CHANGE_FIELDS)
    .filter(([field]) => body[field] !== undefined)
    .map(([field, parse]) => [field, parse(body[field])]));
}
