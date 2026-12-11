const MINUS = '−';

// 450 -> '7:30'; with sign: '+7:30', '−0:15', '0:00'.
export function formatMinutes(min, { sign = false } = {}) {
  const total = Math.abs(min);
  const text = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  if (min < 0) return MINUS + text;
  return sign && min > 0 ? `+${text}` : text;
}

// '08:30' -> 510; anything that is not a time of day -> null.
export function parseTime(text) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

// The legal break for a time at work (SPEC rule 2): 45 minutes over 9 hours, 30 over 6 hours.
const requiredBreak = (present) => {
  if (present > 540) return 45;
  if (present > 360) return 30;
  return 0;
};

// Worked minutes of a single block, as the server will count them: the entered break first, then
// whatever the legal break still asks for. Only a preview; null if the input is no valid block.
export function workedMinutes({ start, end, breakMin = 0 }) {
  const from = parseTime(start ?? '');
  const to = parseTime(end ?? '');
  const pause = Number(breakMin);
  if (from === null || to === null || to <= from || !Number.isInteger(pause) || pause < 0) return null;
  const present = to - from - pause;
  if (present <= 0) return null;
  return present - Math.max(0, requiredBreak(present) - pause);
}

// For typed hour balances: '3:15', '-2:00', '−0:30', '5' -> minutes; '' -> 0; invalid -> null.
export function parseMinutes(text) {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  const match = /^([+\-−])?\s*(\d{1,4})(?::([0-5]\d))?$/.exec(trimmed);
  if (!match) return null;
  const [, prefix, hours, minutes = '0'] = match;
  const total = Number(hours) * 60 + Number(minutes);
  return prefix === '-' || prefix === MINUS ? -total : total;
}
