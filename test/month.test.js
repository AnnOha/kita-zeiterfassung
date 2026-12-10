import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carryInMinutes } from '../server/calc/carryover.js';
import { monthRange } from '../server/calc/dates.js';
import { calculateDays, sumTotals } from '../server/calc/month.js';
import { vacationSummary } from '../server/calc/vacation.js';

const rule = (validFrom, weekdays, start, end) => ({
  validFrom,
  days: weekdays.map((weekday) => ({ weekday, start, end })),
});
const FULL_TIME = rule('2026-01-01', [1, 2, 3, 4, 5], '08:00', '16:30');

const person = (overrides) => ({
  startDate: '2026-01-01',
  openingBalanceMin: 0,
  vacationDays: 30,
  rules: [FULL_TIME],
  ...overrides,
});

const work = (date, start, end, breakMin = 0) =>
  ({ date, type: 'work', start, end, breakMin });
const absence = (date, type) => ({ date, type, start: null, end: null, breakMin: 0 });

const TODAY = '2026-03-18';
const days = (who, month, entries = [], today = TODAY) => {
  const { first, last } = monthRange(month);
  return calculateDays({ person: who, entries, from: first, to: last, today, state: 'NI' });
};

test('the monthly target covers exactly the days inside the month', () => {
  // April 2026 starts on a Wednesday and ends on a Thursday: 22 weekdays.
  assert.equal(sumTotals(days(person(), '2026-04')).plannedTargetMin, 22 * 480);
  const fourDays = person({ rules: [rule('2026-01-01', [1, 2, 3, 4], '08:00', '14:00')] });
  // March 2026 has 18 days from Monday to Thursday.
  assert.equal(sumTotals(days(fourDays, '2026-03')).plannedTargetMin, 18 * 360);
});

test('there is no target before the start date', () => {
  const lateStarter = person({ startDate: '2026-03-16' });
  assert.equal(sumTotals(days(lateStarter, '2026-03')).plannedTargetMin, 12 * 480);
});

test('totals of the running month only include days that already count', () => {
  const entries = [work('2026-03-02', '08:00', '17:30', 30)];
  const totals = sumTotals(days(person(), '2026-03', entries));
  // 2 to 17 March are 12 weekdays; today has no entry yet.
  assert.deepEqual(totals, {
    targetMin: 12 * 480, creditedMin: 540, balanceMin: 540 - 12 * 480, plannedTargetMin: 22 * 480,
  });
});

test('a new schedule does not change earlier months', () => {
  const changed = person({
    rules: [FULL_TIME, rule('2026-03-01', [1, 2], '08:00', '12:00')],
  });
  assert.equal(sumTotals(days(changed, '2026-02')).plannedTargetMin, 20 * 480);
  assert.equal(sumTotals(days(changed, '2026-03')).plannedTargetMin, 10 * 240);
});

test('carry-over is the opening balance plus all counted days before the month', () => {
  const who = person({ startDate: '2026-02-23', openingBalanceMin: 100 });
  const entries = [
    work('2026-02-23', '08:00', '17:30', 30), // +60
    work('2026-02-24', '08:00', '14:00'), //    -120
    absence('2026-02-25', 'vacation'), //          0
    absence('2026-02-26', 'sick'), //              0
    //                       27 February missing: -480
  ];
  const carryIn = (month) => carryInMinutes({
    person: who, entries, monthStart: `${month}-01`, today: TODAY, state: 'NI',
  });
  assert.equal(carryIn('2026-01'), 100);
  assert.equal(carryIn('2026-02'), 100);
  assert.equal(carryIn('2026-03'), -440);
  // Twelve missing days in March; nothing after today adds to it.
  assert.equal(carryIn('2026-04'), -440 - 12 * 480);
  assert.equal(carryIn('2027-04'), -440 - 12 * 480);
});

test('vacation is counted on working days that are not holidays', () => {
  const who = person({ startDate: '2026-02-02', vacationDays: 24 });
  const entries = [
    '2025-12-29', // another year
    '2026-01-12', // before the start date
    '2026-02-02',
    '2026-02-07', // Saturday
    '2026-03-18', // today counts as taken
    '2026-03-19',
    '2026-04-03', // Good Friday
    '2026-04-07',
  ].map((date) => absence(date, 'vacation'));
  entries.push(absence('2026-02-03', 'sick'));
  const summary = vacationSummary({
    person: who, entries, year: '2026', today: TODAY, state: 'NI',
  });
  assert.deepEqual(summary, { entitlement: 24, taken: 2, planned: 2, remaining: 20 });
});

test('vacation of the previous year does not count for this year', () => {
  // Employed since December 2025, so 29 December 2025 is a working day after the start date.
  const who = person({
    startDate: '2025-12-01', rules: [{ ...FULL_TIME, validFrom: '2025-12-01' }],
  });
  const entries = ['2025-12-29', '2025-12-30', '2026-01-02']
    .map((date) => absence(date, 'vacation'));
  const summary = (year) =>
    vacationSummary({ person: who, entries, year, today: TODAY, state: 'NI' });
  assert.deepEqual(summary('2025'), { entitlement: 30, taken: 2, planned: 0, remaining: 28 });
  assert.deepEqual(summary('2026'), { entitlement: 30, taken: 1, planned: 0, remaining: 29 });
});
