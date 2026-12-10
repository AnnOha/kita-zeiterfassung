const MINUS = '−';

export const ROLE_NAMES = { mitarbeiter: 'Mitarbeiter/in', leitung: 'Leitung', traeger: 'Träger' };
export const ABSENCE_NAMES = { vacation: 'Urlaub', sick: 'Krank' };

// '7:30'; the sign is left to the caller.
export function formatDuration(minutes) {
  const total = Math.abs(minutes);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// '+0:15', '−0:45', '0:00'
export function formatBalance(minutes) {
  let sign = '';
  if (minutes > 0) sign = '+';
  if (minutes < 0) sign = MINUS;
  return sign + formatDuration(minutes);
}

export function balanceClass(minutes) {
  if (minutes < 0) return 'negative';
  return minutes === 0 ? 'zero' : null;
}

export const formatRange = ({ start, end }) => `${start}–${end}`;

export function plural(count, one, many) {
  const sign = count < 0 ? MINUS : '';
  return `${sign}${Math.abs(count)} ${Math.abs(count) === 1 ? one : many}`;
}

export const formatDays = (count) => plural(count, 'Tag', 'Tage');

// For the input field "Stundenstand bei Beginn", which is typed with an ordinary minus.
export const toBalanceInput = (minutes) => (minutes < 0 ? '-' : '') + formatDuration(minutes);

// '3:15', '-2:00' or '5' as minutes; null if the text is none of these.
export function parseBalance(text) {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  const match = /^([+\-−])?\s*(\d{1,4})(?::([0-5]\d))?$/.exec(trimmed);
  if (!match) return null;
  const [, sign, hours, minutes = '0'] = match;
  const total = Number(hours) * 60 + Number(minutes);
  return sign === '-' || sign === MINUS ? -total : total;
}

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// Preview of the daily target while typing fixed hours (the server does the real calculation):
// 30 minutes break for more than six hours. Null if the two times do not make a working day.
export function targetMinutes(start, end) {
  if (!start || !end || end <= start) return null;
  const duration = toMinutes(end) - toMinutes(start);
  return duration > 360 ? duration - 30 : duration;
}
