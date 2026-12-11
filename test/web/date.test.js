import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, formatClock, formatDate, formatMonth, localDate, monthOf, weekdayName,
} from '../../web/src/lib/date.js';

// Daylight saving time and a zone west of UTC are where careless date handling shows.
for (const zone of ['Europe/Berlin', 'America/New_York']) {
  test(`calendar days stay put in ${zone}`, () => {
    process.env.TZ = zone;
    assert.equal(localDate(new Date(2026, 2, 29, 0, 30)), '2026-03-29');
    assert.equal(localDate(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
    assert.equal(addDays('2026-03-28', 1), '2026-03-29');
    assert.equal(addDays('2026-10-25', 1), '2026-10-26');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2028-03-01', -1), '2028-02-29');
    assert.equal(formatDate('2026-12-10'), 'Do 10.12.');
    assert.equal(formatMonth('2026-12'), 'Dezember 2026');
  });
}

test('month arithmetic across years', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', -1), '2026-12');
  assert.equal(addMonths('2026-05', -17), '2024-12');
  assert.equal(monthOf('2026-12-10'), '2026-12');
});

test('German names', () => {
  assert.equal(formatMonth('2027-03'), 'März 2027');
  assert.equal(formatDate('2026-12-10', 'long'), 'Donnerstag, 10. Dezember 2026');
  assert.equal(formatDate('2026-12-07', 'short'), 'Mo 07.12.');
  assert.equal(weekdayName(1), 'Montag');
  assert.equal(weekdayName(7), 'Sonntag');
});

test('time stamps in local time', () => {
  process.env.TZ = 'Europe/Berlin';
  assert.equal(formatClock('2026-12-10T06:14:00Z'), '07:14');
  assert.equal(formatClock('2026-12-31T23:30:00Z'), '00:30');
  assert.equal(localDate(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
});
