import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, countDays, eachDay, isDate, localDate, monthRange, weekdayOf,
} from '../server/calc/dates.js';

// Daylight saving time is where careless date handling shows.
process.env.TZ = 'Europe/Berlin';

test('the local date is not shifted by the time zone', () => {
  assert.equal(localDate(new Date(2026, 2, 29, 0, 30)), '2026-03-29');
  assert.equal(localDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(localDate(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
});

test('calendar arithmetic across daylight saving time, month and year ends', () => {
  assert.equal(addDays('2026-03-28', 1), '2026-03-29');
  assert.equal(addDays('2026-03-29', 1), '2026-03-30');
  assert.equal(addDays('2026-10-25', 1), '2026-10-26');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(countDays('2026-03-01', '2026-03-31'), 31);
  assert.equal(eachDay('2026-10-24', '2026-10-27').length, 4);
  assert.deepEqual(eachDay('2026-10-27', '2026-10-24'), []);
});

test('weekdays are numbered from Monday = 1', () => {
  assert.equal(weekdayOf('2026-03-02'), 1);
  assert.equal(weekdayOf('2026-03-08'), 7);
});

test('month ranges know the length of each month', () => {
  assert.deepEqual(monthRange('2026-02'), { first: '2026-02-01', last: '2026-02-28' });
  assert.deepEqual(monthRange('2028-02'), { first: '2028-02-01', last: '2028-02-29' });
  assert.deepEqual(monthRange('2026-12'), { first: '2026-12-01', last: '2026-12-31' });
});

test('only real dates are accepted', () => {
  for (const value of ['2026-02-29', '2026-13-01', '2026-00-10', '26-01-01', '2026-1-1',
    '1899-01-01', '2026-01-01T00:00', '', null, 20260101]) {
    assert.equal(isDate(value), false, String(value));
  }
  assert.equal(isDate('2028-02-29'), true);
});
