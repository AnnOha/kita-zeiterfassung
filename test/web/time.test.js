import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  formatMinutes, parseMinutes, parseTime, workedMinutes,
} from '../../web/src/lib/time.js';
import { dayTarget } from '../../web/src/screens/people/hours.js';

test('minutes as hours and minutes', () => {
  assert.equal(formatMinutes(450), '7:30');
  assert.equal(formatMinutes(5), '0:05');
  assert.equal(formatMinutes(0), '0:00');
  assert.equal(formatMinutes(-15), '−0:15');
  assert.equal(formatMinutes(6000), '100:00');
});

test('balances carry a sign, zero does not', () => {
  assert.equal(formatMinutes(450, { sign: true }), '+7:30');
  assert.equal(formatMinutes(-15, { sign: true }), '−0:15');
  assert.equal(formatMinutes(0, { sign: true }), '0:00');
});

test('times of day', () => {
  assert.equal(parseTime('08:30'), 510);
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('23:59'), 1439);
  for (const bad of ['24:00', '8:30', '08:60', '0830', '', ' 08:30']) {
    assert.equal(parseTime(bad), null, bad);
  }
});

test('typed hour balances', () => {
  assert.equal(parseMinutes(''), 0);
  assert.equal(parseMinutes('3:15'), 195);
  assert.equal(parseMinutes('-2:00'), -120);
  assert.equal(parseMinutes('−0:30'), -30);
  assert.equal(parseMinutes('+5'), 300);
  assert.equal(parseMinutes('1:75'), null);
  assert.equal(parseMinutes('abc'), null);
});

test('break preview of a single block (SPEC rule 2)', () => {
  const worked = (start, end, breakMin = 0) => workedMinutes({ start, end, breakMin });
  assert.equal(worked('08:00', '14:00'), 360);
  assert.equal(worked('08:00', '14:15'), 345);
  assert.equal(worked('08:00', '17:00'), 510);
  assert.equal(worked('08:00', '17:01'), 496);
  assert.equal(worked('08:00', '17:01', 30), 511);
  assert.equal(worked('08:00', '17:46', 30), 541);
  assert.equal(worked('08:00', '17:01', 45), 496);
  assert.equal(worked('08:00', '18:00', 60), 540);
  assert.equal(worked('08:00', '14:15', 15), 360);
});

test('break preview of input that is no block', () => {
  assert.equal(workedMinutes({ start: '', end: '16:00', breakMin: '0' }), null);
  assert.equal(workedMinutes({ start: '16:00', end: '08:00', breakMin: '0' }), null);
  assert.equal(workedMinutes({ start: '08:00', end: '09:00', breakMin: '60' }), null);
  assert.equal(workedMinutes({ start: '08:00', end: '16:00', breakMin: '-5' }), null);
  assert.equal(workedMinutes({ start: '08:00', end: '16:00', breakMin: '2.5' }), null);
  assert.equal(workedMinutes({ start: '08:00', end: '16:00', breakMin: '30' }), 450);
});

test('target of a weekday uses the same rule', () => {
  assert.equal(dayTarget({ start: '08:00', end: '16:30' }), 480);
  assert.equal(dayTarget({ start: '07:00', end: '17:00' }), 555);
  assert.equal(dayTarget({ start: null, end: null }), null);
});
