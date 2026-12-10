import { addDays } from '../../lib/date.js';

// ISO 8601: week 1 is the week with the year's first Thursday.
export function isoWeek(day) {
  const thursday = addDays(day.date, 4 - day.weekday);
  const [year, month, date] = thursday.split('-').map(Number);
  const dayOfYear = (Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 1)) / 86_400_000;
  return Math.floor(dayOfYear / 7) + 1;
}

// The days of a month in weeks from Monday to Sunday; the first and last week may be shorter.
export function splitIntoWeeks(days) {
  const weeks = [];
  for (const day of days) {
    if (day.weekday === 1 || weeks.length === 0) weeks.push({ number: isoWeek(day), days: [] });
    weeks.at(-1).days.push(day);
  }
  return weeks;
}

// Sum of the balances of the days that count; null if none of them counts yet.
export function weekBalance(days) {
  const counted = days.filter((day) => day.balanceMin !== null);
  if (counted.length === 0) return null;
  return counted.reduce((sum, day) => sum + day.balanceMin, 0);
}
