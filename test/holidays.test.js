import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  easterSunday, holidayName, holidaysOf, STATES,
} from '../server/calc/holidays.js';

test('Easter Sunday', () => {
  const known = {
    2008: '2008-03-23', 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05',
    2027: '2027-03-28', 2028: '2028-04-16', 2038: '2038-04-25',
  };
  for (const [year, date] of Object.entries(known)) {
    assert.equal(easterSunday(Number(year)), date);
  }
});

test('all holidays of North Rhine-Westphalia in 2026', () => {
  assert.deepEqual([...holidaysOf(2026, 'NW').keys()].sort(), [
    '2026-01-01', // Neujahr
    '2026-04-03', // Karfreitag
    '2026-04-06', // Ostermontag
    '2026-05-01', // Tag der Arbeit
    '2026-05-14', // Christi Himmelfahrt
    '2026-05-25', // Pfingstmontag
    '2026-06-04', // Fronleichnam
    '2026-10-03', // Tag der Deutschen Einheit
    '2026-11-01', // Allerheiligen
    '2026-12-25',
    '2026-12-26',
  ]);
});

test('number of holidays in each of the 16 states', () => {
  const counts = {
    BW: 12, BY: 12, BE: 10, BB: 12, HB: 10, HH: 10, HE: 10, MV: 11,
    NI: 10, NW: 11, RP: 11, SL: 12, SN: 11, ST: 11, SH: 10, TH: 11,
  };
  assert.deepEqual([...STATES].sort(), Object.keys(counts).sort());
  for (const state of STATES) {
    assert.equal(holidaysOf(2026, state).size, counts[state], state);
  }
});

test('holidays that only some states have', () => {
  const cases = [
    ['2026-01-06', 'BY', 'Heilige Drei Könige'],
    ['2026-03-08', 'BE', 'Internationaler Frauentag'],
    ['2026-04-05', 'BB', 'Ostersonntag'],
    ['2026-05-24', 'BB', 'Pfingstsonntag'],
    ['2026-06-04', 'HE', 'Fronleichnam'],
    ['2026-08-15', 'SL', 'Mariä Himmelfahrt'],
    ['2026-09-20', 'TH', 'Weltkindertag'],
    ['2026-10-31', 'NI', 'Reformationstag'],
  ];
  for (const [date, state, name] of cases) {
    assert.equal(holidayName(date, state), name, `${state} ${date}`);
  }
  assert.equal(holidayName('2026-01-06', 'NW'), null);
  assert.equal(holidayName('2026-08-15', 'BY'), null);
  assert.equal(holidayName('2026-10-31', 'NW'), null);
});

test('Buß- und Bettag in Saxony is the Wednesday before 23 November', () => {
  for (const date of ['2023-11-22', '2026-11-18', '2027-11-17']) {
    assert.equal(holidayName(date, 'SN'), 'Buß- und Bettag', date);
  }
  assert.equal(holidayName('2026-11-18', 'ST'), null);
});
