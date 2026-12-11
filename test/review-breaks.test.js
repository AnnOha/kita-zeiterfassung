import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workTime } from '../server/calc/day.js';
import { requiredBreak, targetMinutes } from '../server/calc/schedule.js';

const block = (start, end, breakMin = 0) => ({ start, end, breakMin });
const worked = (...blocks) => workTime(blocks).workedMin;

test('45 minutes of break are due for more than nine hours', () => {
  assert.deepEqual([360, 361, 540, 541].map(requiredBreak), [0, 30, 30, 45]);
  assert.equal(worked(block('07:00', '18:30', 30)), 10 * 60 + 45);
  assert.equal(worked(block('07:00', '16:00')), 8 * 60 + 30);
  assert.equal(worked(block('07:00', '16:30', 30)), 9 * 60);
  assert.equal(targetMinutes({ start: '07:00', end: '17:00' }), 10 * 60 - 45);
});

test('beyond the 30 minutes inside a long block, a gap counts towards the 45', () => {
  assert.equal(worked(block('08:00', '16:30', 30), block('19:00', '20:30')), 9 * 60 + 30);
  assert.equal(worked(block('08:00', '16:30'), block('19:00', '20:30')), 9 * 60 + 30);
  // Two blocks of five hours: a 15-minute gap leaves 30 of the 45 minutes to deduct.
  assert.equal(worked(block('07:00', '12:00'), block('12:15', '17:15')), 10 * 60 - 30);
  assert.equal(worked(block('07:00', '12:00'), block('12:45', '17:45')), 10 * 60);
});
