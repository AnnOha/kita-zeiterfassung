import { addDays, weekdayOf } from './dates.js';

// Rules as in force since 2023. One-off holidays and those that apply only in some towns
// (e.g. Mariä Himmelfahrt in parts of Bavaria) are not covered.

export const STATES = [
  'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH',
];

// [month-day, name, states]; without states the holiday applies everywhere.
const FIXED = [
  ['01-01', 'Neujahr'],
  ['01-06', 'Heilige Drei Könige', ['BW', 'BY', 'ST']],
  ['03-08', 'Internationaler Frauentag', ['BE', 'MV']],
  ['05-01', 'Tag der Arbeit'],
  ['08-15', 'Mariä Himmelfahrt', ['SL']],
  ['09-20', 'Weltkindertag', ['TH']],
  ['10-03', 'Tag der Deutschen Einheit'],
  ['10-31', 'Reformationstag', ['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH']],
  ['11-01', 'Allerheiligen', ['BW', 'BY', 'NW', 'RP', 'SL']],
  ['12-25', '1. Weihnachtstag'],
  ['12-26', '2. Weihnachtstag'],
];

// [days after Easter Sunday, name, states]
const EASTER_BASED = [
  [-2, 'Karfreitag'],
  [0, 'Ostersonntag', ['BB']],
  [1, 'Ostermontag'],
  [39, 'Christi Himmelfahrt'],
  [49, 'Pfingstsonntag', ['BB']],
  [50, 'Pfingstmontag'],
  [60, 'Fronleichnam', ['BW', 'BY', 'HE', 'NW', 'RP', 'SL']],
];

// Gregorian Easter after Meeus/Jones/Butcher.
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  const month = String(Math.floor(n / 31)).padStart(2, '0');
  const day = String((n % 31) + 1).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// The Wednesday before 23 November.
function dayOfPrayer(year) {
  let day = `${year}-11-22`;
  while (weekdayOf(day) !== 3) day = addDays(day, -1);
  return day;
}

const cache = new Map();

export function holidaysOf(year, state) {
  const key = `${year}-${state}`;
  if (!cache.has(key)) {
    const applies = ([, , states]) => !states || states.includes(state);
    const easter = easterSunday(year);
    const holidays = new Map([
      ...FIXED.filter(applies).map(([monthDay, name]) => [`${year}-${monthDay}`, name]),
      ...EASTER_BASED.filter(applies).map(([offset, name]) => [addDays(easter, offset), name]),
    ]);
    if (state === 'SN') holidays.set(dayOfPrayer(year), 'Buß- und Bettag');
    cache.set(key, holidays);
  }
  return cache.get(key);
}

export function holidayName(date, state) {
  return holidaysOf(Number(date.slice(0, 4)), state).get(date) ?? null;
}
