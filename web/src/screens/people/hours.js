import { formatMinutes, workedMinutes } from '../../lib/time.js';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

export const EMPTY_WEEK = WEEKDAYS.map((weekday) => ({ weekday, start: null, end: null }));

export const DEFAULT_WEEK = EMPTY_WEEK.map((day) => (day.weekday > 5 ? day : {
  ...day, start: '08:00', end: day.weekday === 5 ? '14:00' : '16:00',
}));

// Target of a weekday (SPEC rule 1): the fixed hours minus the legal break. Only a preview while
// typing; the server does the real calculation. null if the two times are no working day.
export const dayTarget = ({ start, end }) => workedMinutes({ start, end });

export const isDayOff = (day) => !day.start && !day.end;

export const weekTarget = (days) => days.reduce((sum, day) => sum + (dayTarget(day) ?? 0), 0);

export const countWorkDays = (days) => days.filter((day) => dayTarget(day) !== null).length;

export const suggestedVacationDays = (workDays) => Math.round((30 * workDays) / 5);

// "Stundenstand bei Beginn" is typed with an ordinary minus.
export const balanceInput = (minutes) => (minutes < 0 ? '-' : '') + formatMinutes(Math.abs(minutes));
