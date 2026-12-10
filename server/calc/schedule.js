import { toMinutes, weekdayOf } from './dates.js';

const BREAK_AFTER_MIN = 360;
const BREAK_MIN = 30;

// Statutory break: due only for more than six hours.
export function requiredBreak(presentMin) {
  return presentMin > BREAK_AFTER_MIN ? BREAK_MIN : 0;
}

// rules: [{ validFrom, days }] sorted by validFrom. Before the first rule starts, the first one
// is returned so that a person who starts next month still has visible hours.
export function currentRule(rules, date) {
  return rules.findLast((rule) => rule.validFrom <= date) ?? rules[0] ?? null;
}

// The fixed hours of a person on a date as { start, end }, or null on days off and outside
// the time between startDate and endDate (endDate is null while the account is active).
export function timesOn(person, date) {
  if (date < person.startDate || (person.endDate && date > person.endDate)) return null;
  const rule = person.rules.findLast((candidate) => candidate.validFrom <= date);
  const day = rule?.days.find((candidate) => candidate.weekday === weekdayOf(date));
  return day?.start ? { start: day.start, end: day.end } : null;
}

export function targetMinutes(times) {
  if (!times) return 0;
  const duration = toMinutes(times.end) - toMinutes(times.start);
  return duration - requiredBreak(duration);
}
