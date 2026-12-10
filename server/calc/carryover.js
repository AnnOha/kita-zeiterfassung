import { addDays } from './dates.js';
import { calculateDays, sumTotals } from './month.js';

// Balance at the beginning of a month: opening balance plus every counted day before it.
// person: { startDate, openingBalanceMin, rules }
export function carryInMinutes({ person, entries, monthStart, today, state }) {
  const lastDayBefore = addDays(monthStart, -1);
  // Days after today never count, so there is no need to walk into the future.
  const to = lastDayBefore < today ? lastDayBefore : today;
  const days = calculateDays({ person, entries, from: person.startDate, to, today, state });
  return person.openingBalanceMin + sumTotals(days).balanceMin;
}
