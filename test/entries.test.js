import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addWorkEntry } from '../server/services/bookings.js';
import { startKita, weekdays, workBody } from './helpers.js';

async function setup(t) {
  const app = await startKita(t);
  const anna = await app.login('anna');
  const { id } = app.users.anna;
  return {
    ...app,
    anna,
    add: (overrides) => anna('POST', `/api/users/${id}/entries`, workBody(overrides)),
    absent: (type, from, to = from) =>
      anna('POST', `/api/users/${id}/absences`, { type, from, to }),
    month: async (month = '2026-03') =>
      (await anna('GET', `/api/users/${id}/month/${month}`)).body,
    history: async (month = '2026-03') =>
      (await anna('GET', `/api/users/${id}/history?month=${month}`)).body.changes,
  };
}

const dayOf = (month, date) => month.days.find((day) => day.date === date);

test('invalid work entries are rejected', async (t) => {
  const { add, db } = await setup(t);
  const invalid = [
    { date: '2026-02-30' },
    { date: undefined },
    { start: '8:00' },
    { end: '24:00' },
    { end: '08:00' },
    { start: '17:00' },
    { breakMin: -1 },
    { breakMin: 510 },
    { breakMin: 7.5 },
    { breakMin: '30' },
    { note: 'x'.repeat(201) },
    { note: 5 },
  ];
  for (const overrides of invalid) {
    const response = await add(overrides);
    assert.equal(response.status, 400, JSON.stringify(overrides));
    assert.equal(typeof response.body.error, 'string');
  }
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM entries').get().total, 0);
  assert.equal((await add({ breakMin: 509, note: 'x'.repeat(200) })).status, 200);
});

test('work blocks must not overlap', async (t) => {
  const { add, anna } = await setup(t);
  const first = await add({ start: '08:00', end: '12:00', breakMin: 0 });
  assert.equal((await add({ start: '11:59', end: '13:00', breakMin: 0 })).status, 409);
  assert.equal((await add({ start: '07:00', end: '17:00', breakMin: 0 })).status, 409);
  const second = await add({ start: '12:00', end: '13:00', breakMin: 0 });
  assert.equal(second.status, 200);
  const move = await anna('PUT', `/api/entries/${second.body.entry.id}`,
    workBody({ start: '09:00', end: '10:00', breakMin: 0 }));
  assert.equal(move.status, 409);
  // An entry does not collide with its own old version.
  const longer = await anna('PUT', `/api/entries/${first.body.entry.id}`,
    workBody({ start: '07:30', end: '12:00', breakMin: 0 }));
  assert.equal(longer.status, 200);
});

test('vacation excludes work and sickness; sickness allows work', async (t) => {
  const { add, absent } = await setup(t);
  await absent('vacation', '2026-03-09');
  assert.equal((await add({ date: '2026-03-09' })).status, 409);
  assert.equal((await absent('sick', '2026-03-09')).body.created, 0);

  await absent('sick', '2026-03-10');
  assert.equal((await add({ date: '2026-03-10', end: '10:00', breakMin: 0 })).status, 200);
  assert.deepEqual((await absent('vacation', '2026-03-10')).body, {
    created: 0, skipped: [{ date: '2026-03-10', reason: 'Krankheit ist bereits eingetragen' }],
  });

  await add({ date: '2026-03-11' });
  assert.equal((await absent('vacation', '2026-03-11')).body.created, 0);
  assert.equal((await absent('sick', '2026-03-11')).body.created, 1);
});

test('absences are booked on working days only', async (t) => {
  const { absent } = await setup(t);
  // Wednesday before Easter to the Tuesday after it.
  const response = await absent('vacation', '2026-04-01', '2026-04-07');
  assert.deepEqual(response.body, {
    created: 3,
    skipped: [
      { date: '2026-04-03', reason: 'Feiertag: Karfreitag' },
      { date: '2026-04-06', reason: 'Feiertag: Ostermontag' },
    ],
  });
});

test('absence periods are limited and checked', async (t) => {
  const { absent } = await setup(t);
  assert.equal((await absent('vacation', '2026-05-01', '2026-07-01')).status, 200);
  assert.equal((await absent('sick', '2026-05-01', '2026-07-02')).status, 400);
  assert.equal((await absent('sick', '2026-05-02', '2026-05-01')).status, 400);
  assert.equal((await absent('holiday', '2026-05-04')).status, 400);
});

test('only work entries can be edited; deleting keeps the data', async (t) => {
  const { anna, absent, add, month, db } = await setup(t);
  await absent('vacation', '2026-03-09');
  const vacation = dayOf(await month(), '2026-03-09').entries[0];
  assert.deepEqual(vacation, {
    id: vacation.id, date: '2026-03-09', type: 'vacation', start: null, end: null,
    breakMin: 0, note: '',
  });
  assert.equal((await anna('PUT', `/api/entries/${vacation.id}`, workBody())).status, 400);

  const { entry } = (await add()).body;
  assert.equal((await anna('DELETE', `/api/entries/${entry.id}`)).status, 204);
  assert.equal((await anna('DELETE', `/api/entries/${entry.id}`)).status, 404);
  assert.equal((await anna('PUT', `/api/entries/${entry.id}`, workBody())).status, 404);
  assert.deepEqual(dayOf(await month(), '2026-03-16').entries, []);
  const row = db.prepare('SELECT deleted_at FROM entries WHERE id = ?').get(entry.id);
  assert.ok(row.deleted_at);
});

test('every change is logged with the state before and after', async (t) => {
  const { add, login, history, advanceMinutes } = await setup(t);
  const { entry } = (await add()).body;
  advanceMinutes(1);
  const leitung = await login('leitung');
  const path = `/api/entries/${entry.id}`;
  const updated = (await leitung('PUT', path, workBody({ end: '17:00' }))).body.entry;
  advanceMinutes(1);
  await leitung('DELETE', path);

  const changes = await history();
  assert.deepEqual(changes.map((change) => [change.action, change.actorName]), [
    ['delete', 'leitung'], ['update', 'leitung'], ['create', 'anna'],
  ]);
  const [removed, edited, created] = changes;
  assert.deepEqual([created.before, created.after], [null, entry]);
  assert.deepEqual([edited.before, edited.after], [entry, updated]);
  assert.deepEqual([removed.before, removed.after], [updated, null]);
  assert.equal(removed.date, '2026-03-16');
  assert.match(removed.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
});

test('moving an entry to another month shows in both histories', async (t) => {
  const { anna, add, history } = await setup(t);
  const { entry } = (await add({ date: '2026-02-27' })).body;
  await anna('PUT', `/api/entries/${entry.id}`, workBody({ date: '2026-03-02' }));
  assert.deepEqual((await history('2026-02')).map((change) => change.action), ['update', 'create']);
  assert.deepEqual((await history('2026-03')).map((change) => change.action), ['update']);
  assert.equal((await anna('GET', '/api/users/3/history')).status, 400);
});

test('absence bookings are logged as well', async (t) => {
  const { absent, history } = await setup(t);
  await absent('sick', '2026-03-02', '2026-03-04');
  assert.equal((await history()).length, 3);
});

test('an entry is not saved if its log record cannot be written', async (t) => {
  const { db, users } = await setup(t);
  db.exec(`CREATE TRIGGER broken_log BEFORE INSERT ON audit_log
    BEGIN SELECT RAISE(ABORT, 'log unavailable'); END`);
  const attempt = () => addWorkEntry(db, {
    actorId: users.anna.id, userId: users.anna.id, now: new Date(),
    fields: { date: '2026-03-16', start: '08:00', end: '12:00', breakMin: 0, note: '' },
  });
  assert.throws(attempt, /log unavailable/);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM entries').get().total, 0);
});

test('the Leitung books the summer closure for all active staff', async (t) => {
  const { login, users, add } = await setup(t);
  await add({ date: '2026-08-03' });
  const leitung = await login('leitung');
  await leitung('PATCH', `/api/users/${users.ben.id}`, { active: false });
  const response = await leitung('POST', '/api/closures',
    { from: '2026-08-03', to: '2026-08-09', note: 'Sommerschließzeit' });
  // Five working days for the Leitung and for anna, minus the day anna works.
  assert.deepEqual(response.body, {
    created: 9,
    skipped: [{ userId: users.anna.id, date: '2026-08-03', reason: 'Arbeitszeit ist eingetragen' }],
  });
});

test('month and overview have the agreed shape and numbers', async (t) => {
  const { add, month, login, users } = await setup(t);
  await add({ date: '2026-03-02', end: '17:30' });
  const result = await month();
  assert.deepEqual(Object.keys(result), [
    'user', 'month', 'today', 'days', 'totals', 'carryInMin', 'carryOutMin', 'vacation',
  ]);
  assert.deepEqual(result.user, { id: users.anna.id, displayName: 'anna' });
  assert.equal(result.today, '2026-03-18');
  assert.equal(result.days.length, 31);
  // Only counted days (2 to 17 March) are summed up; the planned target is the whole month.
  assert.deepEqual(result.totals, {
    targetMin: 12 * 480, creditedMin: 540, balanceMin: 540 - 12 * 480, plannedTargetMin: 22 * 480,
  });
  assert.deepEqual(Object.keys(dayOf(result, '2026-03-02')), [
    'date', 'weekday', 'holiday', 'scheduled', 'targetMin', 'entries', 'grossMin',
    'autoBreakMin', 'workedMin', 'creditedMin', 'balanceMin', 'status',
  ]);
  assert.deepEqual(dayOf(result, '2026-03-02').scheduled, { start: '08:00', end: '16:30' });
  assert.equal(dayOf(result, '2026-03-02').balanceMin, 60);
  assert.equal(dayOf(result, '2026-03-07').status, 'free');

  const leitung = await login('leitung');
  const { rows } = (await leitung('GET', '/api/overview?month=2026-03')).body;
  assert.deepEqual(rows.map((row) => row.displayName), ['anna', 'ben', 'leitung']);
  assert.deepEqual(rows[0], {
    userId: users.anna.id,
    displayName: 'anna',
    targetMin: result.totals.targetMin,
    creditedMin: 540,
    balanceMin: result.totals.balanceMin,
    carryOutMin: result.carryOutMin,
    vacationRemaining: 30,
    missingDays: 11,
  });
  assert.equal((await leitung('GET', '/api/overview?month=2026-3')).status, 400);
});

test('deactivated people stay in the overview of months they have entries in', async (t) => {
  const { add, login, users } = await setup(t);
  await add({ date: '2026-02-02' });
  const leitung = await login('leitung');
  await leitung('PATCH', `/api/users/${users.anna.id}`, { active: false });
  const names = async (month) => (await leitung('GET', `/api/overview?month=${month}`))
    .body.rows.map((row) => row.displayName);
  assert.ok((await names('2026-02')).includes('anna'));
  assert.ok(!(await names('2026-03')).includes('anna'));
});

test('there is no target after the day of deactivation', async (t) => {
  const { login, users, advanceMinutes } = await setup(t);
  const account = `/api/users/${users.anna.id}`;
  let leitung = await login('leitung');
  const plannedTarget = async (month) =>
    (await leitung('GET', `${account}/month/${month}`)).body.totals.plannedTargetMin;
  // Deactivated on 18 March: 13 working days from 2 to 18 March.
  await leitung('PATCH', account, { active: false });

  advanceMinutes(14 * 24 * 60);
  leitung = await login('leitung');
  // Saying "inactive" again must not move the end date.
  await leitung('PATCH', account, { active: false });
  const march = (await leitung('GET', `${account}/month/2026-03`)).body;
  assert.equal(march.totals.targetMin, 13 * 480);
  assert.equal(march.totals.plannedTargetMin, 13 * 480);
  assert.equal(dayOf(march, '2026-03-18').status, 'missing');
  const after = dayOf(march, '2026-03-19');
  assert.deepEqual([after.targetMin, after.scheduled, after.balanceMin, after.status],
    [0, null, 0, 'free']);
  const april = (await leitung('GET', `${account}/month/2026-04`)).body;
  assert.equal(april.totals.plannedTargetMin, 0);
  assert.equal(april.carryOutMin, march.carryOutMin);

  const reactivated = await leitung('PATCH', account, { active: true });
  assert.ok(!('endDate' in reactivated.body.user));
  assert.equal(await plannedTarget('2026-03'), 22 * 480);
  assert.equal(await plannedTarget('2026-04'), 22 * 480);
});

test('creating and changing accounts is validated', async (t) => {
  const { login, users } = await setup(t);
  const leitung = await login('leitung');
  const account = {
    username: 'Jörg.K', displayName: 'Jörg Klein', role: 'mitarbeiter',
    password: 'ein-langes-passwort', vacationDays: 24, startDate: '2026-03-01',
    openingBalanceMin: -30, days: weekdays.slice(0, 4),
  };
  const created = await leitung('POST', '/api/users', account);
  assert.equal(created.status, 200);
  assert.equal(created.body.user.username, 'jörg.k');
  assert.equal(created.body.user.active, true);
  assert.equal((await leitung('POST', '/api/users', account)).status, 409);
  const rename = { username: 'JÖRG.K' };
  assert.equal((await leitung('PATCH', `/api/users/${users.ben.id}`, rename)).status, 409);

  const invalid = [
    { username: 'a b' }, { displayName: '  ' }, { role: 'admin' }, { password: 'kurz' },
    { vacationDays: -1 }, { startDate: 'gestern' }, { openingBalanceMin: 1.5 },
    { days: 'montags' }, { days: [{ weekday: 8 }] }, { days: [{ weekday: 1, start: '08:00' }] },
    { days: [{ weekday: 1 }, { weekday: 1 }] }, { days: [null] },
  ];
  for (const overrides of invalid) {
    const body = { ...account, username: 'neu', ...overrides };
    assert.equal((await leitung('POST', '/api/users', body)).status, 400,
      JSON.stringify(overrides));
  }
  const path = `/api/users/${created.body.user.id}`;
  assert.equal((await leitung('PATCH', path, { active: 'nein' })).status, 400);
});

test('a Träger account needs no start date, vacation or working hours', async (t) => {
  const { login } = await setup(t);
  const leitung = await login('leitung');
  const account = (username, overrides) => leitung('POST', '/api/users', {
    username, displayName: 'Träger', role: 'traeger', password: 'ein-langes-passwort',
    vacationDays: 0, openingBalanceMin: 0, days: [], ...overrides,
  });
  const freeWeek = weekdays.map(({ weekday }) => ({ weekday, start: null, end: null }));
  const responses = [
    await account('ohne', {}),
    await account('leer', { startDate: '', days: freeWeek }),
    await account('heute', { startDate: '2026-03-18', days: freeWeek }),
  ];
  for (const response of responses) {
    assert.equal(response.status, 200, response.body.error);
    assert.equal(response.body.user.startDate, '2026-03-18');
  }
  assert.equal((await account('falsch', { startDate: 'bald' })).status, 400);
  assert.equal((await account('person', { role: 'mitarbeiter' })).status, 400);
});

test('a new schedule applies from its date; the current one is returned', async (t) => {
  const { login, users, month } = await setup(t);
  const leitung = await login('leitung');
  const path = `/api/users/${users.anna.id}/schedule`;
  const mondaysOnly = [{ weekday: 1, start: '09:00', end: '12:00' }];
  const saved = await leitung('PUT', path, { validFrom: '2026-04-01', days: mondaysOnly });
  assert.equal(saved.body.days.length, 7);
  assert.deepEqual(saved.body.days[1], { weekday: 2, start: null, end: null });

  assert.equal((await leitung('GET', path)).body.validFrom, '2026-01-01');
  assert.equal((await month('2026-03')).totals.plannedTargetMin, 22 * 480);
  assert.equal((await month('2026-04')).totals.plannedTargetMin, 4 * 180);
});

test('moving the start date earlier takes the first schedule along', async (t) => {
  const { login, users, month } = await setup(t);
  const leitung = await login('leitung');
  await leitung('PATCH', `/api/users/${users.anna.id}`, { startDate: '2025-12-01' });
  assert.equal((await month('2025-12')).totals.plannedTargetMin, 23 * 480);
});
