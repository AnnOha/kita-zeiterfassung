import { toMinutes, weekdayOf } from './dates.js';
import { requiredBreak, targetMinutes } from './schedule.js';

// Shorter interruptions do not count as a break.
const MIN_GAP_MIN = 15;

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
const length = (block) => toMinutes(block.end) - toMinutes(block.start);

function gapMinutes(sorted) {
  return sum(sorted.slice(1)
    .map((block, index) => toMinutes(block.start) - toMinutes(sorted[index].end))
    .filter((gap) => gap >= MIN_GAP_MIN));
}

// A block of more than six hours needs its break inside it: a later gap, for example before
// an evening meeting, does not replace it. Only without such a block do gaps count.
function automaticBreak(sorted) {
  const due = (block) => requiredBreak(length(block) - block.breakMin);
  if (sorted.some((block) => due(block) > 0)) {
    return sum(sorted.map((block) => Math.max(0, due(block) - block.breakMin)));
  }
  const enteredMin = sum(sorted.map((block) => block.breakMin));
  const presentMin = sum(sorted.map(length)) - enteredMin;
  return Math.max(0, requiredBreak(presentMin) - enteredMin - gapMinutes(sorted));
}

// blocks: non-overlapping work entries of one day.
export function workTime(blocks) {
  const sorted = blocks.toSorted((a, b) => a.start.localeCompare(b.start));
  const grossMin = sum(sorted.map(length));
  const autoBreakMin = automaticBreak(sorted);
  const workedMin = grossMin - sum(sorted.map((block) => block.breakMin)) - autoBreakMin;
  return { grossMin, autoBreakMin, workedMin };
}

function creditedMinutes({ holiday, types, targetMin, workedMin }) {
  if (holiday) return targetMin + workedMin;
  if (types.has('vacation')) return targetMin;
  if (types.has('sick')) return Math.max(targetMin, workedMin);
  return workedMin;
}

function statusOf({ started, holiday, types, targetMin, past }) {
  if (!started) return 'before-start';
  if (holiday) return 'holiday';
  if (types.has('vacation')) return 'vacation';
  if (types.has('sick')) return 'sick';
  if (types.has('work')) return 'worked';
  if (targetMin === 0) return 'free';
  return past ? 'missing' : 'open';
}

export function evaluateDay({ date, today, startDate, holiday, times, entries }) {
  const types = new Set(entries.map((entry) => entry.type));
  const started = date >= startDate;
  const targetMin = targetMinutes(times);
  const work = workTime(entries.filter((entry) => entry.type === 'work'));
  const creditedMin = creditedMinutes({ holiday, types, targetMin, workedMin: work.workedMin });
  const counts = started && (date < today || (date === today && entries.length > 0));
  return {
    date,
    weekday: weekdayOf(date),
    holiday,
    scheduled: times,
    targetMin,
    entries,
    ...work,
    creditedMin,
    balanceMin: counts ? creditedMin - targetMin : null,
    status: statusOf({ started, holiday, types, targetMin, past: date < today }),
  };
}
