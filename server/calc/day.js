import { toMinutes, weekdayOf } from './dates.js';
import { BLOCK_BREAK_MIN, requiredBreak, targetMinutes } from './schedule.js';

// Shorter interruptions do not count as a break.
const MIN_GAP_MIN = 15;

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
const length = (block) => toMinutes(block.end) - toMinutes(block.start);
const gapBefore = (block, previous) => toMinutes(block.start) - toMinutes(previous.end);
const grossMinutes = (blocks) => sum(blocks.map(length));
const breakMinutes = (blocks) => sum(blocks.map((block) => block.breakMin));
const presentMinutes = (blocks) => grossMinutes(blocks) - breakMinutes(blocks);

function gapMinutes(sorted) {
  return sum(sorted.slice(1)
    .map((block, index) => gapBefore(block, sorted[index]))
    .filter((gap) => gap >= MIN_GAP_MIN));
}

// Blocks separated by a shorter interruption form one block.
function joinClose(sorted) {
  const joined = [];
  for (const block of sorted) {
    const last = joined.at(-1);
    if (last && gapBefore(block, last.at(-1)) < MIN_GAP_MIN) last.push(block);
    else joined.push([block]);
  }
  return joined;
}

// A block of more than six hours needs 30 minutes of break inside it: a later gap, for example
// before an evening meeting, does not replace them. The rest of the break the whole day needs
// (45 minutes over nine hours) may also be a gap between blocks.
function automaticBreak(sorted) {
  const insideBlocks = sum(joinClose(sorted)
    .filter((blocks) => requiredBreak(presentMinutes(blocks)) > 0)
    .map((blocks) => Math.max(0, BLOCK_BREAK_MIN - breakMinutes(blocks))));
  const wholeDay = requiredBreak(presentMinutes(sorted)) - breakMinutes(sorted) - gapMinutes(sorted);
  return Math.max(insideBlocks, wholeDay);
}

// blocks: non-overlapping work entries of one day.
export function workTime(blocks) {
  const sorted = blocks.toSorted((a, b) => a.start.localeCompare(b.start));
  const grossMin = grossMinutes(sorted);
  const autoBreakMin = automaticBreak(sorted);
  return { grossMin, autoBreakMin, workedMin: presentMinutes(sorted) - autoBreakMin };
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
