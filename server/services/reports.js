import { carryInMinutes } from '../calc/carryover.js';
import { monthRange } from '../calc/dates.js';
import { calculateDays, sumTotals } from '../calc/month.js';
import { vacationSummary } from '../calc/vacation.js';
import { listEntries } from '../store/entries.js';
import { listUsers } from '../store/users.js';
import { loadPerson } from './accounts.js';

export function monthReport(db, user, month, { today, state }) {
  const person = loadPerson(db, user);
  const entries = listEntries(db, user.id);
  const { first, last } = monthRange(month);
  const days = calculateDays({ person, entries, from: first, to: last, today, state });
  const totals = sumTotals(days);
  const carryInMin = carryInMinutes({ person, entries, monthStart: first, today, state });
  return {
    user: { id: user.id, displayName: user.displayName },
    month,
    today,
    days,
    totals,
    carryInMin,
    carryOutMin: carryInMin + totals.balanceMin,
    vacation: vacationSummary({ person, entries, year: month.slice(0, 4), today, state }),
  };
}

// Deactivated accounts only appear for months in which they still have entries.
export function overviewRows(db, month, context) {
  return listUsers(db)
    .filter((user) => user.role !== 'traeger')
    .map((user) => ({ user, report: monthReport(db, user, month, context) }))
    .filter(({ user, report }) => user.active || report.days.some((day) => day.entries.length > 0))
    .map(({ user, report }) => ({
      userId: user.id,
      displayName: user.displayName,
      targetMin: report.totals.targetMin,
      creditedMin: report.totals.creditedMin,
      balanceMin: report.totals.balanceMin,
      carryOutMin: report.carryOutMin,
      vacationRemaining: report.vacation.remaining,
      missingDays: report.days.filter((day) => day.status === 'missing').length,
    }));
}
