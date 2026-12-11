import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startKita, workBody } from './support/helpers.js';

// The clock of startKita stands on Wednesday, 18 March 2026.
async function setup(t) {
  const app = await startKita(t);
  const anna = await app.login('anna');
  const leitung = await app.login('leitung');
  const { id } = app.users.anna;
  return {
    ...app,
    anna,
    leitung,
    add: (overrides) => anna('POST', `/api/users/${id}/entries`, workBody(overrides)),
    absent: (type, from, to = from) =>
      leitung('POST', `/api/users/${id}/absences`, { type, from, to }),
  };
}

test('work cannot be recorded for days after today; absences can', async (t) => {
  const { add, absent } = await setup(t);
  const tomorrow = await add({ date: '2026-03-19' });
  assert.deepEqual([tomorrow.status, tomorrow.body.field], [400, 'date']);
  assert.equal((await add({ date: '2026-03-18' })).status, 200);
  assert.equal((await absent('vacation', '2026-03-19', '2026-03-20')).body.created, 2);
});

test('work outside the employment is refused, absences skip those days', async (t) => {
  const { add, absent, leitung, users } = await setup(t);
  const before = await add({ date: '2025-12-31' });
  assert.deepEqual([before.status, before.body.field], [400, 'date']);
  await leitung('PATCH', `/api/users/${users.anna.id}`, { endDate: '2026-03-12' });
  const after = await add({ date: '2026-03-13' });
  assert.deepEqual([after.status, after.body.field], [400, 'date']);
  assert.equal((await add({ date: '2026-03-12' })).status, 200);

  const { created, skipped } = (await absent('vacation', '2025-12-30', '2026-01-02')).body;
  assert.equal(created, 1);
  assert.deepEqual(skipped, [
    { date: '2025-12-30', reason: 'vor Beginn' },
    { date: '2025-12-31', reason: 'vor Beginn' },
    { date: '2026-01-01', reason: 'Feiertag: Neujahr' },
  ]);
  const late = (await absent('sick', '2026-03-12', '2026-03-16')).body;
  assert.equal(late.created, 1);
  assert.deepEqual(late.skipped.map((day) => day.reason), ['nach Ende', 'nach Ende']);
});

test('saving an entry unchanged writes nothing', async (t) => {
  const { add, anna, db } = await setup(t);
  const { entry } = (await add()).body;
  const same = await anna('PUT', `/api/entries/${entry.id}`, workBody());
  assert.deepEqual([same.status, same.body.entry], [200, entry]);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM audit_log').get().total, 1);
  await anna('PUT', `/api/entries/${entry.id}`, workBody({ note: 'geändert' }));
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM audit_log').get().total, 2);
});

test('an overlap names the field start', async (t) => {
  const { add } = await setup(t);
  await add();
  const overlap = await add({ start: '16:00', end: '17:00', breakMin: 0 });
  assert.deepEqual([overlap.status, overlap.body.field], [409, 'start']);
});

test('the overview lists deactivated people while they have a target or entries', async (t) => {
  const { leitung, users, createUser } = await setup(t);
  createUser('spaeter', { startDate: '2026-05-01' });
  await leitung('PATCH', `/api/users/${users.anna.id}`, { active: false });
  const rows = async (month) =>
    (await leitung('GET', `/api/overview?month=${month}`)).body.rows;
  const march = await rows('2026-03');
  assert.deepEqual(march.map((row) => [row.displayName, row.active]),
    [['anna', false], ['ben', true], ['leitung', true]]);
  assert.deepEqual(Object.keys(march[0]), [
    'userId', 'displayName', 'active', 'targetMin', 'creditedMin', 'balanceMin', 'carryOutMin',
    'vacationRemaining', 'missingDays',
  ]);
  assert.deepEqual((await rows('2026-04')).map((row) => row.displayName), ['ben', 'leitung']);
  assert.ok((await rows('2026-05')).some((row) => row.displayName === 'spaeter'));
});
