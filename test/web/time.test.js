import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMinutes, parseMinutes, parseTime } from '../../web/src/lib/time.js';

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
