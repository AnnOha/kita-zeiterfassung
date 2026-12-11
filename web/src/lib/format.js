// How numbers, dates and hours read on screen (DESIGN.md §9). Pure functions, no React.
import {
  formatDate, formatMonth, toUtc, weekdayName,
} from './date.js';
import { formatMinutes } from './time.js';

const NBSP = ' ';
const MINUS = '−';

// '2026-12-01' -> '01.12.2026'
export const formatNumericDate = (date) => date.split('-').reverse().join('.');

// '2026-12' -> 'Dezember'
export const monthName = (month) => formatMonth(month).split(' ')[0];

export const dayNumber = (date) => Number(date.slice(8));
export const weekdayShort = (date) => formatDate(date).slice(0, 2);
// '1.12.' and 'Di 1.12.'
export const formatDayMonth = (date) => `${dayNumber(date)}.${Number(date.slice(5, 7))}.`;
export const formatDayShort = (date) => `${weekdayShort(date)} ${formatDayMonth(date)}`;
// 'Donnerstag, 10. Dezember'
export const formatDayLong = (date) => formatDate(date, 'long').replace(/ \d{4}$/, '');

export const formatRange = ({ start, end }) => `${start}–${end}`;
export const formatHours = (minutes) => `${formatMinutes(minutes)}${NBSP}Std.`;
export const formatBalance = (minutes) => formatMinutes(minutes, { sign: true });

// A whole number with a real minus: -2 -> '−2'
export const formatCount = (count) => (count < 0 ? `${MINUS}${-count}` : String(count));

export const dayUnit = (count) => (Math.abs(count) === 1 ? 'Tag' : 'Tage');

// 1 -> '1 Tag', -2 -> '−2 Tage'
export const formatDays = (count) => `${formatCount(count)}${NBSP}${dayUnit(count)}`;

export const formatPersons = (count) => `${count} ${count === 1 ? 'Person' : 'Personen'}`;

const dayMonthYear = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const dayMonth = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' });

// '2. bis 20. August 2027', '20. Juli bis 7. August 2027', '28. Dezember 2026 bis 3. Januar 2027'
export function formatPeriod(from, to) {
  const end = dayMonthYear.format(toUtc(to));
  if (from.slice(0, 7) === to.slice(0, 7)) return `${dayNumber(from)}. bis ${end}`;
  if (from.slice(0, 4) === to.slice(0, 4)) return `${dayMonth.format(toUtc(from))} bis ${end}`;
  return `${dayMonthYear.format(toUtc(from))} bis ${end}`;
}

// A week of ScheduleDays in parts: ['Mo–Do 08:00–16:00', 'Fr 08:00–14:00'].
// Neighbouring weekdays with the same hours become one part; days off are left out.
export function weekParts(days) {
  const runs = [];
  for (const day of days.filter((each) => each.start && each.end)) {
    const hours = formatRange(day);
    const last = runs.at(-1);
    if (last?.hours === hours && last.to === day.weekday - 1) last.to = day.weekday;
    else runs.push({ from: day.weekday, to: day.weekday, hours });
  }
  const short = (weekday) => weekdayName(weekday).slice(0, 2);
  return runs.map(({ from, to, hours }) => (
    from === to ? `${short(from)} ${hours}` : `${short(from)}–${short(to)} ${hours}`
  ));
}

export function describeWeek(days) {
  const parts = weekParts(days);
  return parts.length === 0 ? 'keine festen Zeiten' : parts.join(', ');
}
