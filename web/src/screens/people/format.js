export const formatDays = (count) => `${count}\u00a0${count === 1 ? 'Tag' : 'Tage'}`.replace('-', '−');

export const formatPersons = (count) => `${count} ${count === 1 ? 'Person' : 'Personen'}`;

// '2026-08-01' -> '01.08.2026'
export const formatNumericDate = (date) => date.split('-').reverse().join('.');

const dayMonthYear = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const dayMonth = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const toUtc = (date) => new Date(`${date}T00:00:00Z`);

// '2. bis 20. August 2027', '20. Juli bis 7. August 2027', '28. Dezember 2026 bis 3. Januar 2027'
export function formatPeriod(from, to) {
  const end = dayMonthYear.format(toUtc(to));
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}. bis ${end}`;
  if (from.slice(0, 4) === to.slice(0, 4)) return `${dayMonth.format(toUtc(from))} bis ${end}`;
  return `${dayMonthYear.format(toUtc(from))} bis ${end}`;
}
