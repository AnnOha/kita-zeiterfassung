import { holidayName } from './holidays.js';
import { timesOn } from './schedule.js';

// person: { startDate, vacationDays, rules }
export function vacationSummary({ person, entries, year, today, state }) {
  const dates = entries
    .filter((entry) => entry.type === 'vacation' && entry.date.startsWith(`${year}-`))
    .map((entry) => entry.date)
    .filter((date) => timesOn(person, date) && !holidayName(date, state));
  const taken = dates.filter((date) => date <= today).length;
  const planned = dates.length - taken;
  return {
    entitlement: person.vacationDays,
    taken,
    planned,
    remaining: person.vacationDays - taken - planned,
  };
}
