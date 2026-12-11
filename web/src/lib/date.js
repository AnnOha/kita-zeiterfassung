// Dates are 'YYYY-MM-DD' and months 'YYYY-MM' strings; both sort correctly as text.
// new Date('2026-12-01') means midnight UTC, so such strings are only turned into UTC dates here
// and formatted in UTC, which keeps the calendar day whatever the local time zone is.

const pad = (number) => String(number).padStart(2, '0');
const parts = (text) => text.split('-').map(Number);
export const toUtc = (date) => {
  const [year, month, day = 1] = parts(date);
  return new Date(Date.UTC(year, month - 1, day));
};
const fromUtc = (instant) => (
  `${instant.getUTCFullYear()}-${pad(instant.getUTCMonth() + 1)}-${pad(instant.getUTCDate())}`
);
const german = (options) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...options });
const monthYear = german({ month: 'long', year: 'numeric' });
const longDate = german({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekdayLong = german({ weekday: 'long' });

// The calendar day of a point in time, in local time: 'YYYY-MM-DD'.
export function localDate(instant) {
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}`;
}

export const today = () => localDate(new Date());

// ISO time stamp -> '07:14' in local time.
export function formatClock(iso) {
  const instant = new Date(iso);
  return `${pad(instant.getHours())}:${pad(instant.getMinutes())}`;
}

export const monthOf = (date) => date.slice(0, 7);

export function addDays(date, n) {
  const instant = toUtc(date);
  instant.setUTCDate(instant.getUTCDate() + n);
  return fromUtc(instant);
}

export function addMonths(month, n) {
  const [year, number] = parts(month);
  const total = year * 12 + number - 1 + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

// '2026-12' -> 'Dezember 2026'
export const formatMonth = (month) => monthYear.format(toUtc(month));

// 1 (Monday) .. 7 (Sunday) -> 'Montag'; 2023-01-02 was a Monday.
export const weekdayName = (weekday) => weekdayLong.format(toUtc(addDays('2023-01-01', weekday)));

// 'short': 'Do 10.12.', 'long': 'Donnerstag, 10. Dezember 2026'
export function formatDate(date, style = 'short') {
  if (style === 'long') return longDate.format(toUtc(date));
  const weekday = weekdayLong.format(toUtc(date)).slice(0, 2);
  return `${weekday} ${date.slice(8, 10)}.${date.slice(5, 7)}.`;
}
