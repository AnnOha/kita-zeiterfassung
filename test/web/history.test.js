import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupByDay } from '../../web/src/screens/history/changes.js';

test('changes are grouped by the local day they were made, in the given order', () => {
  process.env.TZ = 'Europe/Berlin';
  const changes = [
    { at: '2026-12-10T06:14:00Z' },
    { at: '2026-12-09T23:30:00Z' },
    { at: '2026-12-09T22:59:00Z' },
    { at: '2026-12-08T10:00:00Z' },
  ];
  const groups = groupByDay(changes);
  assert.deepEqual(groups.map((group) => group.day), ['2026-12-10', '2026-12-09', '2026-12-08']);
  assert.deepEqual(groups.map((group) => group.changes.length), [2, 1, 1]);
  assert.equal(groupByDay([]).length, 0);
});
