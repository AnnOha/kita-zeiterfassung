import { eachDay } from './dates.js';
import { evaluateDay } from './day.js';
import { holidayName } from './holidays.js';
import { timesOn } from './schedule.js';

// person: { startDate, rules }
export function calculateDays({ person, entries, from, to, today, state }) {
  const byDate = Map.groupBy(entries, (entry) => entry.date);
  return eachDay(from, to).map((date) => evaluateDay({
    date,
    today,
    startDate: person.startDate,
    holiday: holidayName(date, state),
    times: timesOn(person, date),
    entries: byDate.get(date) ?? [],
  }));
}

// targetMin and creditedMin cover the days that already count (balanceMin is not null);
// plannedTargetMin is the target of every day passed in.
export function sumTotals(days) {
  let targetMin = 0;
  let creditedMin = 0;
  let plannedTargetMin = 0;
  for (const day of days) {
    plannedTargetMin += day.targetMin;
    if (day.balanceMin !== null) {
      targetMin += day.targetMin;
      creditedMin += day.creditedMin;
    }
  }
  return { targetMin, creditedMin, balanceMin: creditedMin - targetMin, plannedTargetMin };
}
