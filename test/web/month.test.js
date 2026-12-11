import assert from 'node:assert/strict';
import { test } from 'node:test';
import { breakMinutes, canAddTime, showsResult } from '../../web/src/screens/month/day.js';
import { isoWeek, splitIntoWeeks, weekBalance } from '../../web/src/screens/month/weeks.js';
import { addDays } from '../../web/src/lib/date.js';

const day = (fields) => ({
  date: '2026-12-08',
  weekday: 2,
  targetMin: 450,
  creditedMin: 0,
  balanceMin: null,
  autoBreakMin: 0,
  entries: [],
  status: 'open',
  ...fields,
});
const work = (breakMin) => ({ type: 'work', start: '08:00', end: '16:00', breakMin });

test('"Ist" and balance only for days that count and have something', () => {
  assert.equal(showsResult(day({ balanceMin: null, creditedMin: 450 })), false);
  assert.equal(showsResult(day({ balanceMin: 0, targetMin: 0, creditedMin: 0 })), false);
  assert.equal(showsResult(day({ balanceMin: -450, creditedMin: 0 })), true);
  assert.equal(showsResult(day({ balanceMin: 120, targetMin: 0, creditedMin: 120 })), true);
});

test('time can be added up to today, not on vacation or before the start', () => {
  const today = '2026-12-10';
  assert.equal(canAddTime(day({ date: '2026-12-10' }), today), true);
  assert.equal(canAddTime(day({ date: '2026-12-11' }), today), false);
  assert.equal(canAddTime(day({ status: 'missing' }), today), true);
  assert.equal(canAddTime(day({ status: 'sick' }), today), true);
  assert.equal(canAddTime(day({ status: 'holiday' }), today), true);
  assert.equal(canAddTime(day({ status: 'vacation' }), today), false);
  assert.equal(canAddTime(day({ status: 'before-start' }), today), false);
});

test('break of a day: entered breaks plus the automatic one', () => {
  assert.equal(breakMinutes(day({ entries: [work(0)], autoBreakMin: 30 })), 30);
  assert.equal(breakMinutes(day({ entries: [work(20), work(10)], autoBreakMin: 15 })), 45);
  assert.equal(breakMinutes(day({ entries: [{ type: 'vacation', breakMin: 0 }] })), 0);
});

const daysOf = (first, count, firstWeekday) => Array.from({ length: count }, (_, index) => ({
  date: addDays(first, index), weekday: ((firstWeekday - 1 + index) % 7) + 1, balanceMin: null,
}));

test('ISO weeks at the turn of the year', () => {
  assert.equal(isoWeek({ date: '2026-12-31', weekday: 4 }), 53);
  assert.equal(isoWeek({ date: '2025-12-29', weekday: 1 }), 1);
  assert.equal(isoWeek({ date: '2027-01-01', weekday: 5 }), 53);
  assert.equal(isoWeek({ date: '2027-01-04', weekday: 1 }), 1);
  assert.equal(isoWeek({ date: '2026-12-07', weekday: 1 }), 50);
});

test('a month in weeks from Monday to Sunday', () => {
  // December 2026 starts on a Tuesday and ends on a Thursday.
  const weeks = splitIntoWeeks(daysOf('2026-12-01', 31, 2));
  assert.deepEqual(weeks.map((week) => week.number), [49, 50, 51, 52, 53]);
  assert.deepEqual(weeks.map((week) => week.days.length), [6, 7, 7, 7, 4]);
  assert.equal(weeks[1].days[0].date, '2026-12-07');
});

test('week balance only over counted days', () => {
  assert.equal(weekBalance(daysOf('2026-12-07', 7, 1)), null);
  const days = daysOf('2026-12-07', 3, 1);
  days[0].balanceMin = 15;
  days[1].balanceMin = -45;
  assert.equal(weekBalance(days), -30);
  days[0].balanceMin = 0;
  days[1].balanceMin = 0;
  assert.equal(weekBalance(days), 0);
});
