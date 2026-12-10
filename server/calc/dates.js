// Dates are 'YYYY-MM-DD' strings and times 'HH:MM' strings; both compare correctly as text.

const MS_PER_DAY = 86_400_000;

const pad = (number) => String(number).padStart(2, '0');

// Calendar arithmetic runs entirely on UTC midnight, so daylight saving time cannot shift a date.
function toUtc(date) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtc(value) {
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
}

// The calendar day as seen on this PC. toISOString() would give yesterday shortly after midnight.
export function localDate(instant) {
  return `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}`;
}

// The round trip rejects days that do not exist, such as 30 February.
export function isDate(value) {
  return typeof value === 'string' && /^20\d\d-\d\d-\d\d$/.test(value)
    && fromUtc(toUtc(value)) === value;
}

export function isMonth(value) {
  return typeof value === 'string' && /^20\d\d-(0[1-9]|1[0-2])$/.test(value);
}

export function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function addDays(date, count) {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + count);
  return fromUtc(value);
}

// 1 = Monday ... 7 = Sunday
export function weekdayOf(date) {
  return toUtc(date).getUTCDay() || 7;
}

export function countDays(from, to) {
  return (toUtc(to) - toUtc(from)) / MS_PER_DAY + 1;
}

export function eachDay(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function monthRange(month) {
  const [year, number] = month.split('-').map(Number);
  return { first: `${month}-01`, last: fromUtc(new Date(Date.UTC(year, number, 0))) };
}
