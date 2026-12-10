import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSWORD, startKita, weekdays, workBody } from './support/helpers.js';

const stored = (db) => ['users', 'schedules', 'entries', 'audit_log']
  .map((table) => db.prepare(`SELECT * FROM ${table}`).all());

const reads = (userId) => [
  `/api/users/${userId}/schedule`,
  `/api/users/${userId}/month/2026-03`,
  `/api/users/${userId}/history?month=2026-03`,
];

// Every route that changes working times or accounts, aimed at the given user and entry.
const writes = (userId, entryId) => [
  ['POST', `/api/users/${userId}/entries`, workBody({ date: '2026-03-17' })],
  ['POST', `/api/users/${userId}/absences`,
    { type: 'vacation', from: '2026-03-23', to: '2026-03-24' }],
  ['PUT', `/api/entries/${entryId}`, workBody({ end: '12:00', breakMin: 0 })],
  ['DELETE', `/api/entries/${entryId}`],
  ['PATCH', `/api/users/${userId}`, { password: 'uebernommen-123', role: 'leitung' }],
  ['PUT', `/api/users/${userId}/schedule`, { validFrom: '2026-01-01', days: [] }],
  ['POST', '/api/users', {
    username: 'neu', displayName: 'Neu', role: 'leitung', password: PASSWORD,
    vacationDays: 30, startDate: '2026-01-01', openingBalanceMin: 0, days: weekdays,
  }],
  ['POST', '/api/closures', { from: '2026-08-03', to: '2026-08-07' }],
];

async function kitaWithEntry(t) {
  const app = await startKita(t);
  const ben = await app.login('ben');
  const created = await ben('POST', `/api/users/${app.users.ben.id}/entries`, workBody());
  return { ...app, entryId: created.body.entry.id };
}

test('without a session nothing can be read or changed', async (t) => {
  const app = await kitaWithEntry(t);
  const stranger = app.client();
  const before = stored(app.db);
  const paths = [
    '/api/me', '/api/users', '/api/overview?month=2026-03', ...reads(app.users.ben.id),
  ];
  for (const path of paths) {
    assert.equal((await stranger('GET', path)).status, 401, path);
  }
  const changes = [
    ...writes(app.users.ben.id, app.entryId),
    ['POST', '/api/logout'],
    ['POST', '/api/password', { currentPassword: PASSWORD, newPassword: 'ein-neues-passwort' }],
  ];
  for (const [method, path, body] of changes) {
    assert.equal((await stranger(method, path, body)).status, 401, `${method} ${path}`);
  }
  const forged = await stranger('GET', '/api/me', undefined, { Cookie: 'kita_session=erfunden' });
  assert.equal(forged.status, 401);
  assert.deepEqual(stored(app.db), before);
});

test('an employee cannot read anything about other people', async (t) => {
  const app = await kitaWithEntry(t);
  const anna = await app.login('anna');
  const paths = [
    '/api/users',
    '/api/overview?month=2026-03',
    ...reads(app.users.ben.id),
    ...reads(app.users.leitung.id),
    ...reads(9999),
  ];
  for (const path of paths) {
    const response = await anna('GET', path);
    assert.equal(response.status, 403, path);
    assert.deepEqual(Object.keys(response.body), ['error'], path);
  }
});

test('an employee cannot change other people by any route', async (t) => {
  const app = await kitaWithEntry(t);
  const anna = await app.login('anna');
  const before = stored(app.db);
  for (const [method, path, body] of writes(app.users.ben.id, app.entryId)) {
    const response = await anna(method, path, body);
    // Someone else's entry looks like one that does not exist.
    const expected = path.startsWith('/api/entries/') ? 404 : 403;
    assert.equal(response.status, expected, `${method} ${path}`);
  }
  assert.deepEqual(stored(app.db), before);
});

test('an employee cannot manage their own account or schedule', async (t) => {
  const app = await startKita(t);
  const anna = await app.login('anna');
  const { id } = app.users.anna;
  assert.equal((await anna('PATCH', `/api/users/${id}`, { vacationDays: 99 })).status, 403);
  assert.equal((await anna('PATCH', `/api/users/${id}`, { role: 'leitung' })).status, 403);
  const schedule = { validFrom: '2026-01-01', days: [] };
  assert.equal((await anna('PUT', `/api/users/${id}/schedule`, schedule)).status, 403);
});

test('an employee reads and changes their own times', async (t) => {
  const app = await startKita(t);
  const anna = await app.login('anna');
  const { id } = app.users.anna;
  for (const path of ['/api/me', ...reads(id)]) {
    assert.equal((await anna('GET', path)).status, 200, path);
  }
  const created = await anna('POST', `/api/users/${id}/entries`, workBody());
  assert.equal(created.status, 200);
  const path = `/api/entries/${created.body.entry.id}`;
  assert.equal((await anna('PUT', path, workBody({ end: '17:00' }))).status, 200);
  assert.equal((await anna('DELETE', path)).status, 204);
  const vacation = { type: 'vacation', from: '2026-03-23', to: '2026-03-24' };
  assert.equal((await anna('POST', `/api/users/${id}/absences`, vacation)).status, 200);
});

test('the Träger can read everything but change nothing', async (t) => {
  const app = await kitaWithEntry(t);
  const traeger = await app.login('traeger');
  const paths = ['/api/users', '/api/overview?month=2026-03', ...reads(app.users.ben.id)];
  for (const path of paths) {
    assert.equal((await traeger('GET', path)).status, 200, path);
  }
  const before = stored(app.db);
  for (const userId of [app.users.ben.id, app.users.traeger.id]) {
    for (const [method, path, body] of writes(userId, app.entryId)) {
      assert.equal((await traeger(method, path, body)).status, 403, `${method} ${path}`);
    }
  }
  assert.deepEqual(stored(app.db), before);
});

test('the Leitung manages other people, but records no times for the Träger', async (t) => {
  const app = await kitaWithEntry(t);
  const leitung = await app.login('leitung');
  const entry = `/api/entries/${app.entryId}`;
  assert.equal((await leitung('PUT', entry, workBody({ end: '17:00' }))).status, 200);
  const path = `/api/users/${app.users.traeger.id}/entries`;
  assert.equal((await leitung('POST', path, workBody())).status, 400);
  assert.equal((await leitung('GET', '/api/users/9999/month/2026-03')).status, 404);
});

test('the last active Leitung stays', async (t) => {
  const app = await startKita(t);
  const leitung = await app.login('leitung');
  const own = `/api/users/${app.users.leitung.id}`;
  for (const change of [{ active: false }, { role: 'mitarbeiter' }, { role: 'traeger' }]) {
    assert.equal((await leitung('PATCH', own, change)).status, 409, JSON.stringify(change));
  }
  assert.equal((await leitung('PATCH', own, { displayName: 'Neuer Name' })).status, 200);

  const second = app.createUser('vertretung', { role: 'leitung' });
  await leitung('PATCH', `/api/users/${second.id}`, { active: false });
  assert.equal((await leitung('PATCH', own, { active: false })).status, 409);

  await leitung('PATCH', `/api/users/${second.id}`, { active: true });
  assert.equal((await leitung('PATCH', own, { role: 'mitarbeiter' })).status, 200);
  assert.equal((await leitung('GET', '/api/users')).status, 403);
});
