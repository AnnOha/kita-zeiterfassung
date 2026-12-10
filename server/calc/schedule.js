import { toMinutes, weekdayOf } from './dates.js';

// Statutory break (ArbZG §4): 30 minutes for more than six hours, 45 for more than nine.
export function requiredBreak(presentMin) {
  if (presentMin > 540) return 45;
  if (presentMin > 360) return 30;
  return 0;
}

// The part of the break that must lie inside one block of more than six hours.
export const BLOCK_BREAK_MIN = 30;

// rules: [{ validFrom, days }] sorted by validFrom. Before the first rule starts, the first one
// is returned so that a person who starts next month still has visible hours.
export function currentRule(rules, date) {
  return rules.findLast((rule) => rule.validFrom <= date) ?? rules[0] ?? null;
}

// Why a person is not employed on a date ('vor Beginn' | 'nach Ende'), or null if employed.
// person: { startDate, endDate (null = open), inactive: [{ from, to }] }
export function employmentGap(person, date) {
  if (date < person.startDate) return 'vor Beginn';
  if (person.endDate && date > person.endDate) return 'nach Ende';
  if (person.inactive?.some(({ from, to }) => from <= date && date <= to)) return 'nach Ende';
  return null;
}

// The hours the schedule names for a date as { start, end }, or null on days off.
export function ruleTimes(person, date) {
  const rule = currentRule(person.rules, date);
  const day = rule?.days.find((candidate) => candidate.weekday === weekdayOf(date));
  return day?.start ? { start: day.start, end: day.end } : null;
}

// The fixed hours of a person on a date, or null on days off and when not employed.
export function timesOn(person, date) {
  return employmentGap(person, date) ? null : ruleTimes(person, date);
}

export function targetMinutes(times) {
  if (!times) return 0;
  const duration = toMinutes(times.end) - toMinutes(times.start);
  return duration - requiredBreak(duration);
}
