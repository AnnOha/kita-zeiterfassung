// Dates are 'YYYY-MM-DD' and months 'YYYY-MM' strings, which also compare correctly as text.
// new Date('2026-12-01') would mean midnight UTC, so strings are never parsed that way.

export const WEEKDAY_NAMES = [
  'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag',
];
const MONTH_NAMES = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

const pad = (number) => String(number).padStart(2, '0');
const parts = (date) => date.split('-').map(Number);

// The calendar day on this device; toISOString() would give yesterday shortly after midnight.
export function localDate(instant = new Date()) {
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}`;
}

export const monthOf = (date) => date.slice(0, 7);
export const currentMonth = () => monthOf(localDate());

export function addMonths(month, count) {
  const [year, number] = parts(month);
  const total = year * 12 + (number - 1) + count;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

function weekdayName(date) {
  const [year, month, day] = parts(date);
  const sundayFirst = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return WEEKDAY_NAMES[(sundayFirst + 6) % 7];
}

export const monthName = (month) => MONTH_NAMES[parts(month)[1] - 1];
export const formatMonth = (month) => `${monthName(month)} ${month.slice(0, 4)}`;

// '09.12.'
export const formatDayMonth = (date) => `${date.slice(8, 10)}.${date.slice(5, 7)}.`;
// '09.12.2026'
export const formatDate = (date) => `${formatDayMonth(date)}${date.slice(0, 4)}`;
// 'Mi'
export const weekdayShort = (date) => weekdayName(date).slice(0, 2);
// 'Mi 09.12.'
export const formatShort = (date) => `${weekdayShort(date)} ${formatDayMonth(date)}`;

// '9. Dezember'
const dayAndMonth = (date) => `${parts(date)[2]}. ${monthName(date)}`;
// 'Mittwoch, 9. Dezember'
export const formatWeekdayDate = (date) => `${weekdayName(date)}, ${dayAndMonth(date)}`;
// 'Mittwoch, 9. Dezember 2026'
export const formatLong = (date) => `${formatWeekdayDate(date)} ${date.slice(0, 4)}`;

// '2. bis 20. August 2027'
export function formatPeriod(from, to) {
  const end = `${dayAndMonth(to)} ${to.slice(0, 4)}`;
  if (from === to) return end;
  if (monthOf(from) === monthOf(to)) return `${parts(from)[2]}. bis ${end}`;
  const year = from.slice(0, 4) === to.slice(0, 4) ? '' : ` ${from.slice(0, 4)}`;
  return `${dayAndMonth(from)}${year} bis ${end}`;
}

// '10.12. 07:14' for an ISO time stamp; the year is only shown if it is not the current one.
export function formatTimestamp(iso) {
  const instant = new Date(iso);
  const date = localDate(instant);
  const sameYear = instant.getFullYear() === new Date().getFullYear();
  const day = sameYear ? formatDayMonth(date) : formatDate(date);
  return `${day} ${pad(instant.getHours())}:${pad(instant.getMinutes())}`;
}
