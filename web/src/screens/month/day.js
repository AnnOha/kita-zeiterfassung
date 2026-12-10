import { formatDate, formatMonth } from '../../lib/date.js';
import { formatMinutes } from '../../lib/time.js';

export const ABSENCE_NAMES = { vacation: 'Urlaub', sick: 'Krank' };

export const workEntries = (day) => day.entries.filter((entry) => entry.type === 'work');
export const absences = (day) => day.entries.filter((entry) => entry.type !== 'work');

export const formatRange = ({ start, end }) => `${start}–${end}`;
export const formatHours = (minutes) => `${formatMinutes(minutes)} Std.`;
export const formatBalance = (minutes) => formatMinutes(minutes, { sign: true });

// '2026-12-01' -> '01.12.2026'
export const formatPlainDate = (date) => date.split('-').reverse().join('.');
export const monthName = (month) => formatMonth(month).split(' ')[0];
export const dayNumber = (date) => Number(date.slice(8));
export const weekdayShort = (date) => formatDate(date).slice(0, 2);
// '1.12.' and 'Di 1.12.'
export const formatDayMonth = (date) => `${dayNumber(date)}.${Number(date.slice(5, 7))}.`;
export const formatDayShort = (date) => `${weekdayShort(date)} ${formatDayMonth(date)}`;
// 'Donnerstag, 10. Dezember'
export const formatDayLong = (date) => formatDate(date, 'long').replace(/ \d{4}$/, '');

export const breakMinutes = (day) => workEntries(day)
  .reduce((sum, entry) => sum + entry.breakMin, day.autoBreakMin);

// "Ist" and the balance are only shown for days that count and have something to show.
export const showsResult = (day) => (
  day.balanceMin !== null && (day.targetMin > 0 || day.creditedMin > 0)
);

// Work can only be recorded up to today, and not on vacation or before the start.
export const canAddTime = (day, today) => (
  day.date <= today && !['before-start', 'vacation'].includes(day.status)
);

export const formatDays = (count) => `${count} ${count === 1 ? 'Tag' : 'Tage'}`;
