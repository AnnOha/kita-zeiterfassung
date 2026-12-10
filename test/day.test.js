import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateDay, workTime } from '../server/calc/day.js';
import { targetMinutes } from '../server/calc/schedule.js';

const block = (start, end, breakMin = 0) => ({ type: 'work', start, end, breakMin });
const absence = (type) => ({ type, start: null, end: null, breakMin: 0 });
const worked = (...blocks) => workTime(blocks).workedMin;
const autoBreak = (...blocks) => workTime(blocks).autoBreakMin;

test('the break is deducted only for more than six hours', () => {
  assert.equal(worked(block('08:00', '14:00')), 360);
  assert.equal(autoBreak(block('08:00', '14:01')), 30);
  assert.equal(worked(block('08:00', '14:01')), 331);
  assert.equal(worked(block('08:00', '14:15')), 345);
});

test('the daily target follows the same rule', () => {
  assert.equal(targetMinutes({ start: '08:00', end: '14:00' }), 360);
  assert.equal(targetMinutes({ start: '08:00', end: '14:01' }), 331);
  assert.equal(targetMinutes({ start: '08:00', end: '14:15' }), 345);
  assert.equal(targetMinutes(null), 0);
});

test('an entered break counts towards the required one', () => {
  assert.equal(autoBreak(block('08:00', '14:15', 15)), 0);
  assert.equal(worked(block('08:00', '14:15', 15)), 360);
  assert.equal(autoBreak(block('08:00', '14:45', 15)), 15);
  assert.equal(autoBreak(block('08:00', '16:30', 30)), 0);
  assert.equal(worked(block('08:00', '16:30', 45)), 465);
});

test('only gaps of at least 15 minutes replace the break', () => {
  assert.equal(autoBreak(block('08:00', '11:00'), block('11:15', '14:30')), 15);
  assert.equal(autoBreak(block('08:00', '11:00'), block('11:14', '14:30')), 30);
  assert.equal(autoBreak(block('08:00', '12:00'), block('12:00', '15:00')), 30);
  assert.equal(autoBreak(block('08:00', '12:00'), block('12:30', '16:30')), 0);
});

test('gaps and entered breaks add up', () => {
  assert.equal(autoBreak(block('08:00', '11:00', 10), block('11:20', '15:00')), 0);
});

test('a block of more than six hours needs the break inside it', () => {
  const meeting = block('19:00', '20:00');
  assert.deepEqual(workTime([block('08:00', '16:30'), meeting]),
    { grossMin: 570, autoBreakMin: 30, workedMin: 540 });
  assert.equal(autoBreak(block('08:00', '16:30', 15), meeting), 15);
  assert.equal(autoBreak(block('08:00', '16:30', 30), meeting), 0);
  // A break entered on another block does not help.
  assert.equal(autoBreak(block('08:00', '16:30'), block('19:00', '20:00', 30)), 30);
  assert.equal(autoBreak(block('06:00', '12:15'), block('13:00', '19:15')), 60);
});

test('blocks less than 15 minutes apart count as one block', () => {
  const meeting = block('19:00', '20:00');
  assert.equal(autoBreak(block('08:00', '12:00'), block('12:00', '16:30'), meeting), 30);
  assert.deepEqual(workTime([block('08:00', '12:00'), block('12:10', '14:30'), meeting]),
    { grossMin: 440, autoBreakMin: 30, workedMin: 410 });
  assert.equal(autoBreak(block('08:00', '12:00', 15), block('12:10', '16:30', 15), meeting), 0);
  assert.equal(autoBreak(block('08:00', '12:00'), block('12:15', '16:30'), meeting), 0);
  assert.equal(autoBreak(block('08:00', '11:00'), block('11:10', '14:00'), meeting), 0);
});

test('without such a block the gaps of the day count', () => {
  assert.deepEqual(workTime([block('08:00', '14:00'), block('19:00', '20:00')]),
    { grossMin: 420, autoBreakMin: 0, workedMin: 420 });
  assert.deepEqual(workTime([block('08:00', '12:00'), block('12:30', '15:30')]),
    { grossMin: 420, autoBreakMin: 0, workedMin: 420 });
  assert.deepEqual(workTime([block('08:00', '12:00'), block('12:00', '15:00')]),
    { grossMin: 420, autoBreakMin: 30, workedMin: 390 });
  // Six hours net of its own break is not yet more than six hours.
  assert.equal(autoBreak(block('08:00', '14:30', 30), block('19:00', '20:00')), 0);
});

test('an evening meeting is added to the day, in any order of entry', () => {
  const result = workTime([block('18:00', '19:30'), block('08:00', '14:00')]);
  assert.deepEqual(result, { grossMin: 450, autoBreakMin: 0, workedMin: 450 });
});

const day = (overrides) => evaluateDay({
  date: '2026-03-16',
  today: '2026-03-18',
  startDate: '2026-01-01',
  holiday: null,
  times: { start: '08:00', end: '14:00' },
  entries: [],
  ...overrides,
});

test('credited time', () => {
  const short = block('08:00', '10:00');
  const long = block('07:00', '15:00');
  assert.equal(day({ holiday: 'Feiertag', entries: [short] }).creditedMin, 360 + 120);
  assert.equal(day({ entries: [absence('vacation')] }).creditedMin, 360);
  assert.equal(day({ entries: [absence('sick')] }).creditedMin, 360);
  assert.equal(day({ entries: [absence('sick'), short] }).creditedMin, 360);
  assert.equal(day({ entries: [absence('sick'), long] }).creditedMin, 450);
  assert.equal(day({ entries: [short] }).creditedMin, 120);
  assert.equal(day({ entries: [short] }).balanceMin, -240);
});

test('which days count towards the balance', () => {
  assert.equal(day({}).balanceMin, -360);
  assert.equal(day({ date: '2026-03-18' }).balanceMin, null);
  assert.equal(day({ date: '2026-03-18', entries: [block('08:00', '15:00')] }).balanceMin, 30);
  assert.equal(day({ date: '2026-03-19', entries: [absence('vacation')] }).balanceMin, null);
  assert.equal(day({ startDate: '2026-03-17', times: null }).balanceMin, null);
});

test('the status is decided in a fixed order', () => {
  const everything = [block('08:00', '09:00'), absence('sick'), absence('vacation')];
  const status = (overrides) => day(overrides).status;
  assert.equal(status({ startDate: '2026-04-01', holiday: 'X', entries: everything }),
    'before-start');
  assert.equal(status({ holiday: 'X', entries: everything }), 'holiday');
  assert.equal(status({ entries: everything }), 'vacation');
  assert.equal(status({ entries: everything.slice(0, 2) }), 'sick');
  assert.equal(status({ entries: everything.slice(0, 1) }), 'worked');
  assert.equal(status({ times: null }), 'free');
  assert.equal(status({}), 'missing');
  assert.equal(status({ date: '2026-03-18' }), 'open');
});
