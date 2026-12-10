import { weekdayName } from '../../lib/date.js';
import { formatMinutes, parseTime } from '../../lib/time.js';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export const EMPTY_WEEK = WEEKDAYS.map((weekday) => ({ weekday, start: null, end: null }));

export const DEFAULT_WEEK = EMPTY_WEEK.map((day) => (day.weekday > 5 ? day : {
  ...day, start: '08:00', end: day.weekday === 5 ? '14:00' : '16:00',
}));

// Only a preview while typing; the server does the real calculation.
// More than six hours lose a 30 minute break. Null if the two times are no working day.
export function dayTarget({ start, end }) {
  const from = parseTime(start ?? '');
  const to = parseTime(end ?? '');
  if (from === null || to === null || to <= from) return null;
  const length = to - from;
  return length > 360 ? length - 30 : length;
}

export const isDayOff = (day) => !day.start && !day.end;

export const weekTarget = (days) => days.reduce((sum, day) => sum + (dayTarget(day) ?? 0), 0);

export const countWorkDays = (days) => days.filter((day) => dayTarget(day) !== null).length;

export const suggestedVacationDays = (workDays) => Math.round((30 * workDays) / 5);

// 'Mo–Do 08:00–16:00, Fr 08:00–14:00'; neighbouring days with the same times are joined.
export function describeWeek(days) {
  const runs = [];
  for (const day of days.filter((candidate) => !isDayOff(candidate))) {
    const last = runs.at(-1);
    const times = `${day.start}–${day.end}`;
    if (last && last.times === times && last.to === day.weekday - 1) last.to = day.weekday;
    else runs.push({ from: day.weekday, to: day.weekday, times });
  }
  if (runs.length === 0) return 'keine festen Zeiten';
  const short = (weekday) => weekdayName(weekday).slice(0, 2);
  return runs.map(({ from, to, times }) => (
    `${from === to ? short(from) : `${short(from)}–${short(to)}`} ${times}`
  )).join(', ');
}

// "Stundenstand bei Beginn" is typed with an ordinary minus.
export const balanceInput = (minutes) => (minutes < 0 ? '-' : '') + formatMinutes(Math.abs(minutes));
