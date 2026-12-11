import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSWORD, startKita, workBody } from './support/helpers.js';

// The clock of startKita stands on Wednesday, 18 March 2026, at noon.
async function setup(t) {
  const app = await startKita(t);
  const leitung = await app.login('leitung');
  const patch = (user, body) => leitung('PATCH', `/api/users/${app.users[user].id}`, body);
  return { ...app, leitung, patch };
}

const minutesUntil = (from, to) => (to - from) / 60_000;

test('an end date can be set, kept and cleared', async (t) => {
  const { patch } = await setup(t);
  assert.equal((await patch('ben', { active: false })).body.user.endDate, '2026-03-18');
  const reactivated = await patch('ben', { active: true });
  assert.deepEqual([reactivated.body.user.active, reactivated.body.user.endDate],
    [true, '2026-03-18']);
  assert.equal((await patch('ben', { endDate: null })).body.user.endDate, null);

  assert.equal((await patch('anna', { endDate: '2026-03-10' })).body.user.endDate, '2026-03-10');
  assert.equal((await patch('anna', { active: false })).body.user.endDate, '2026-03-10');
  const early = await patch('anna', { endDate: '2025-12-31' });
  assert.deepEqual([early.status, early.body.field], [400, 'endDate']);
  assert.equal((await patch('anna', { endDate: 'bald' })).body.field, 'endDate');
  const inactiveStart = await patch('anna', { startDate: '2026-04-01' });
  assert.deepEqual([inactiveStart.status, inactiveStart.body.field], [409, 'startDate']);
});

test('a new start after the end date leaves no missing days in between', async (t) => {
  const app = await setup(t);
  const { id } = app.users.anna;
  await app.patch('anna', { active: false, endDate: '2026-09-30' });
  app.advanceMinutes(minutesUntil(new Date(2026, 2, 18, 12), new Date(2026, 11, 10, 12)));
  const leitung = await app.login('leitung');
  const { body } = await leitung('PATCH', `/api/users/${id}`,
    { active: true, startDate: '2026-12-10' });
  assert.deepEqual([body.user.active, body.user.startDate, body.user.endDate],
    [true, '2026-01-01', null]);

  const month = async (value) => (await leitung('GET', `/api/users/${id}/month/${value}`)).body;
  const [september, october, november, december] = [
    await month('2026-09'), await month('2026-10'), await month('2026-11'), await month('2026-12'),
  ];
  const missing = (report) => report.days.filter((day) => day.status === 'missing').length;
  assert.equal(missing(september), 22);
  assert.deepEqual([missing(october), missing(november)], [0, 0]);
  assert.deepEqual([october.totals.plannedTargetMin, november.totals.plannedTargetMin], [0, 0]);
  assert.equal(november.carryOutMin, september.carryOutMin);
  const status = (date) => december.days.find((day) => day.date === date).status;
  assert.deepEqual([status('2026-12-09'), status('2026-12-10'), status('2026-12-11')],
    ['free', 'open', 'open']);

  const work = await leitung('POST', `/api/users/${id}/entries`, workBody({ date: '2026-11-02' }));
  assert.deepEqual([work.status, work.body.field], [400, 'date']);
  const sick = await leitung('POST', `/api/users/${id}/absences`,
    { type: 'sick', from: '2026-12-07', to: '2026-12-10' });
  assert.equal(sick.body.created, 1);
  assert.deepEqual(sick.body.skipped.map((day) => day.reason), Array(3).fill('nach Ende'));
});

test('the start date cannot move past existing entries', async (t) => {
  const { patch, login, users } = await setup(t);
  const anna = await login('anna');
  await anna('POST', `/api/users/${users.anna.id}/entries`, workBody({ date: '2026-03-16' }));
  const late = await patch('anna', { startDate: '2026-03-17' });
  assert.deepEqual([late.status, late.body.field], [409, 'startDate']);
  assert.equal((await patch('anna', { startDate: '2026-03-16' })).status, 200);
});

test('only people without entries can become Träger', async (t) => {
  const { patch, login, users } = await setup(t);
  const anna = await login('anna');
  await anna('POST', `/api/users/${users.anna.id}/entries`, workBody());
  const refused = await patch('anna', { role: 'traeger' });
  assert.deepEqual([refused.status, refused.body.field], [409, 'role']);
  assert.equal((await patch('ben', { role: 'traeger' })).status, 200);
});

test('unknown fields are rejected', async (t) => {
  const { patch } = await setup(t);
  const response = await patch('anna', { vacationDays: 20, endDatum: '2026-12-31' });
  assert.deepEqual([response.status, response.body.field], [400, 'endDatum']);
  assert.equal((await patch('anna', { id: 99 })).status, 400);
});

test('a new password for the own account needs the current one', async (t) => {
  const { patch } = await setup(t);
  const missing = await patch('leitung', { password: 'ein-neues-passwort' });
  assert.deepEqual([missing.status, missing.body.field], [400, 'currentPassword']);
  const wrong = await patch('leitung',
    { password: 'ein-neues-passwort', currentPassword: 'falsch-falsch' });
  assert.deepEqual([wrong.status, wrong.body.field], [400, 'currentPassword']);
  const right = await patch('leitung',
    { password: 'ein-neues-passwort', currentPassword: PASSWORD });
  assert.equal(right.status, 200);
  assert.equal((await patch('ben', { password: 'fuer-ben-neu-1' })).status, 200);
});

test('account changes are logged with the names at the time', async (t) => {
  const { patch, login, users, advanceMinutes, db } = await setup(t);
  const anna = await login('anna');
  await anna('POST', `/api/users/${users.anna.id}/entries`, workBody());
  advanceMinutes(1);
  await patch('anna', { vacationDays: 28, displayName: 'Anna Berg' });
  advanceMinutes(1);
  await patch('anna', { password: 'zurueckgesetzt-1' });
  advanceMinutes(1);
  await patch('leitung', { displayName: 'Frau Leitung' });

  const history = async (month) => (await (await login('leitung'))('GET',
    `/api/users/${users.anna.id}/history?month=${month}`)).body.changes;
  const changes = await history('2026-03');
  assert.deepEqual(changes.map(({ kind, field, before, after, actorName }) =>
    [kind, field, before, after, actorName]), [
    ['account', 'password', null, null, 'leitung'],
    ['account', 'vacationDays', 30, 28, 'leitung'],
    ['account', 'displayName', 'anna', 'Anna Berg', 'leitung'],
    ['entry', undefined, null, changes.at(-1).after, 'anna'],
  ]);
  assert.equal(changes[0].action, 'update');
  assert.equal(changes[0].date, null);
  assert.ok(!JSON.stringify(changes).includes('zurueckgesetzt'));

  advanceMinutes(20 * 24 * 60);
  await (await login('leitung'))('PATCH', `/api/users/${users.anna.id}`, { vacationDays: 30 });
  assert.deepEqual((await history('2026-04')).map((change) => change.field), ['vacationDays']);
  assert.equal((await history('2026-03')).length, 4);
  const logged = db.prepare('SELECT COUNT(*) AS total FROM account_log').get().total;
  assert.equal(logged, 5);
});

test('an account change is not saved if its log record cannot be written', async (t) => {
  const { patch, db } = await setup(t);
  db.exec(`CREATE TRIGGER broken_log BEFORE INSERT ON account_log
    BEGIN SELECT RAISE(ABORT, 'log unavailable'); END`);
  assert.equal((await patch('anna', { vacationDays: 1 })).status, 500);
  assert.equal(db.prepare("SELECT vacation_days FROM users WHERE username = 'anna'").get()
    .vacation_days, 30);
});
