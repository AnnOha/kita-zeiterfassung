import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  describeWeek, formatBalance, formatDayLong, formatDayShort, formatDays, formatHours,
  formatNumericDate, formatPeriod, formatPersons, monthName, weekParts,
} from '../../web/src/lib/format.js';

const NBSP = ' ';

test('dates', () => {
  assert.equal(formatNumericDate('2026-08-01'), '01.08.2026');
  assert.equal(formatDayShort('2026-12-08'), 'Di 8.12.');
  assert.equal(formatDayLong('2026-12-10'), 'Donnerstag, 10. Dezember');
  assert.equal(monthName('2027-03'), 'März');
});

test('days, hours and balances', () => {
  assert.equal(formatDays(1), `1${NBSP}Tag`);
  assert.equal(formatDays(0), `0${NBSP}Tage`);
  assert.equal(formatDays(-1), `−1${NBSP}Tag`);
  assert.equal(formatDays(-2), `−2${NBSP}Tage`);
  assert.equal(formatHours(450), `7:30${NBSP}Std.`);
  assert.equal(formatBalance(-45), '−0:45');
  assert.equal(formatPersons(1), '1 Person');
  assert.equal(formatPersons(6), '6 Personen');
});

test('periods', () => {
  assert.equal(formatPeriod('2027-08-02', '2027-08-20'), '2. bis 20. August 2027');
  assert.equal(formatPeriod('2027-07-20', '2027-08-07'), '20. Juli bis 7. August 2027');
  assert.equal(formatPeriod('2026-12-28', '2027-01-03'), '28. Dezember 2026 bis 3. Januar 2027');
});

const week = (times) => times.map((hours, index) => {
  const [start, end] = hours ? hours.split('-') : [null, null];
  return { weekday: index + 1, start, end };
});

test('a week in words, neighbouring days with the same hours joined', () => {
  const usual = week(['08:00-16:00', '08:00-16:00', '08:00-16:00', '08:00-16:00', '08:00-14:00', null, null]);
  assert.equal(describeWeek(usual), 'Mo–Do 08:00–16:00, Fr 08:00–14:00');
  const gap = week(['08:00-12:00', null, '08:00-12:00', '08:00-12:00', null, null, null]);
  assert.deepEqual(weekParts(gap), ['Mo 08:00–12:00', 'Mi–Do 08:00–12:00']);
  assert.equal(describeWeek(week([null, null, null, null, null, null, null])), 'keine festen Zeiten');
});
