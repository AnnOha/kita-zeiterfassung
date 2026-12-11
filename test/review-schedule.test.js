import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startKita, weekdays } from './support/helpers.js';

// The clock of startKita stands on Wednesday, 18 March 2026.
async function setup(t) {
  const app = await startKita(t);
  const leitung = await app.login('leitung');
  const path = `/api/users/${app.users.anna.id}/schedule`;
  return {
    ...app,
    leitung,
    path,
    put: (validFrom, extra) => leitung('PUT', path, { validFrom, days: weekdays, ...extra }),
  };
}

test('a schedule starts in the current month at the earliest', async (t) => {
  const { put } = await setup(t);
  const early = await put('2026-02-28');
  assert.deepEqual([early.status, early.body.field], [400, 'validFrom']);
  assert.match(early.body.error, /^Gilt ab/);
  assert.equal((await put('2026-03-01')).status, 200);
});

test('an existing rule is only replaced with replace: true', async (t) => {
  const { put, leitung, path } = await setup(t);
  assert.equal((await put('2026-04-01')).status, 200);
  const again = await put('2026-04-01');
  assert.deepEqual([again.status, again.body.field], [409, 'validFrom']);
  const shorter = [{ weekday: 1, start: '08:00', end: '12:00' }];
  const replaced = await leitung('PUT', path,
    { validFrom: '2026-04-01', days: shorter, replace: true });
  assert.equal(replaced.status, 200);
  assert.equal(replaced.body.days[0].end, '12:00');
});

test('the schedule lists all rules, oldest first, and keeps the old fields', async (t) => {
  const { put, leitung, path } = await setup(t);
  await put('2026-06-01');
  await put('2026-04-01');
  const { body } = await leitung('GET', path);
  assert.deepEqual(Object.keys(body), ['validFrom', 'days', 'upcoming', 'rules']);
  assert.equal(body.validFrom, '2026-01-01');
  assert.equal(body.upcoming.validFrom, '2026-04-01');
  assert.deepEqual(body.rules.map((rule) => rule.validFrom),
    ['2026-01-01', '2026-04-01', '2026-06-01']);
  assert.equal(body.rules[1].days.length, 7);
});

test('only future rules can be deleted, never the first', async (t) => {
  const { put, leitung, path, login, createUser } = await setup(t);
  await put('2026-03-01');
  await put('2026-04-01');
  assert.equal((await leitung('DELETE', `${path}/2026-04-01`)).status, 204);
  assert.equal((await leitung('DELETE', `${path}/2026-04-01`)).status, 404);
  const started = await leitung('DELETE', `${path}/2026-03-01`);
  assert.deepEqual([started.status, started.body.field], [409, 'validFrom']);
  assert.equal((await leitung('DELETE', `${path}/morgen`)).status, 400);

  const later = createUser('neu', { startDate: '2026-05-01' });
  const first = await leitung('DELETE', `/api/users/${later.id}/schedule/2026-05-01`);
  assert.equal(first.status, 409);

  const anna = await login('anna');
  await put('2026-05-01');
  assert.equal((await anna('DELETE', `${path}/2026-05-01`)).status, 403);
  assert.deepEqual((await leitung('GET', path)).body.rules.map((rule) => rule.validFrom),
    ['2026-01-01', '2026-03-01', '2026-05-01']);
});

test('a time error names the weekday', async (t) => {
  const { leitung, path } = await setup(t);
  const days = [
    { weekday: 1, start: '08:00', end: '12:00' }, { weekday: 3, start: '12:00', end: '08:00' },
  ];
  const response = await leitung('PUT', path, { validFrom: '2026-04-01', days });
  assert.equal(response.status, 400);
  assert.equal(response.body.field, 'days');
  assert.equal(response.body.weekday, 3);
});

test('schedule changes appear in the history of the month they were made in', async (t) => {
  const { put, leitung, path, users, advanceMinutes, login } = await setup(t);
  await put('2026-04-01');
  advanceMinutes(1);
  await put('2026-04-01', { replace: true, days: [] });
  // Saving the same rule again changes nothing and is not logged.
  await put('2026-04-01', { replace: true, days: [] });
  advanceMinutes(1);
  await leitung('DELETE', `${path}/2026-04-01`);

  const anna = await login('anna');
  const history = async (month) =>
    (await anna('GET', `/api/users/${users.anna.id}/history?month=${month}`)).body.changes;
  const changes = await history('2026-03');
  assert.deepEqual(changes.map((change) => [change.kind, change.action]), [
    ['schedule', 'delete'], ['schedule', 'update'], ['schedule', 'create'],
  ]);
  const [removed, replaced, created] = changes;
  assert.deepEqual(created, {
    kind: 'schedule',
    at: created.at,
    actorName: 'leitung',
    action: 'create',
    date: '2026-04-01',
    field: 'days',
    before: null,
    after: { validFrom: '2026-04-01', days: weekdays.concat([6, 7].map(
      (weekday) => ({ weekday, start: null, end: null }))) },
  });
  assert.deepEqual(replaced.before, created.after);
  assert.equal(replaced.after.days.every((day) => day.start === null), true);
  assert.deepEqual([removed.before, removed.after], [replaced.after, null]);
  assert.deepEqual(await history('2026-04'), []);
});
