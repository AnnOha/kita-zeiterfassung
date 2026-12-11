import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PASSWORD, startKita } from './support/helpers.js';

const attempt = (client, username, password) =>
  client('POST', '/api/login', { username, password });

test('login sets a protected cookie and never returns the password hash', async (t) => {
  const app = await startKita(t);
  const anna = app.client();
  const response = await attempt(anna, ' ANNA ', PASSWORD);
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body.user), [
    'id', 'username', 'displayName', 'role', 'active', 'vacationDays', 'startDate',
    'openingBalanceMin', 'endDate',
  ]);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /^kita_session=[\w-]{43}; HttpOnly; SameSite=Strict; Path=\/$/);
  const token = cookie.split(';')[0].split('=')[1];
  const { token_hash: tokenHash } = app.db.prepare('SELECT token_hash FROM sessions').get();
  assert.notEqual(tokenHash, token);
  const { password_hash: hash } = app.db
    .prepare("SELECT password_hash FROM users WHERE username = 'anna'").get();
  assert.doesNotMatch(hash, new RegExp(PASSWORD));
});

test('wrong password, unknown and deactivated accounts get the same answer', async (t) => {
  const app = await startKita(t);
  app.db.prepare("UPDATE users SET active = 0 WHERE username = 'ben'").run();
  const client = app.client();
  const answers = [
    await attempt(client, 'anna', 'falsches-passwort'),
    await attempt(client, 'niemand', PASSWORD),
    await attempt(client, 'ben', PASSWORD),
  ];
  for (const answer of answers) {
    assert.equal(answer.status, 401);
    assert.deepEqual(answer.body, answers[0].body);
  }
  assert.equal((await attempt(client, 'anna')).status, 400);
  assert.equal((await attempt(client, { $ne: null }, PASSWORD)).status, 400);
});

test('five failures lock the username for 60 seconds', async (t) => {
  const app = await startKita(t);
  const client = app.client();
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await attempt(client, i % 2 ? 'Anna' : 'anna', 'falsch-falsch')).status, 401);
  }
  assert.equal((await attempt(client, 'anna', PASSWORD)).status, 429);
  assert.equal((await attempt(client, 'ben', PASSWORD)).status, 200);
  app.advanceMinutes(59 / 60);
  assert.equal((await attempt(client, 'anna', PASSWORD)).status, 429);
  app.advanceMinutes(2 / 60);
  assert.equal((await attempt(client, 'anna', PASSWORD)).status, 200);
});

test('a successful login resets the failure count', async (t) => {
  const app = await startKita(t);
  const client = app.client();
  for (let round = 0; round < 2; round += 1) {
    for (let i = 0; i < 4; i += 1) await attempt(client, 'anna', 'falsch-falsch');
    assert.equal((await attempt(client, 'anna', PASSWORD)).status, 200);
  }
});

test('a session ends after 30 minutes without activity', async (t) => {
  const app = await startKita(t);
  const anna = await app.login('anna');
  app.advanceMinutes(29);
  assert.equal((await anna('GET', '/api/me')).status, 200);
  app.advanceMinutes(29);
  assert.equal((await anna('GET', '/api/me')).status, 200);
  app.advanceMinutes(31);
  assert.equal((await anna('GET', '/api/me')).status, 401);
});

test('logout ends the session', async (t) => {
  const app = await startKita(t);
  const client = app.client();
  const login = await attempt(client, 'anna', PASSWORD);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const logout = await client('POST', '/api/logout');
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
  const replay = await app.client()('GET', '/api/me', undefined, { Cookie: cookie });
  assert.equal(replay.status, 401);
});

test('changing the password ends the other sessions', async (t) => {
  const app = await startKita(t);
  const here = await app.login('anna');
  const elsewhere = await app.login('anna');
  const change = (currentPassword, newPassword) =>
    here('POST', '/api/password', { currentPassword, newPassword });
  assert.equal((await change('falsch-falsch', 'ein-neues-passwort')).status, 400);
  assert.equal((await change(PASSWORD, 'zu-kurz')).status, 400);
  assert.equal((await change(PASSWORD, 'ein-neues-passwort')).status, 204);
  assert.equal((await here('GET', '/api/me')).status, 200);
  assert.equal((await elsewhere('GET', '/api/me')).status, 401);
  assert.equal((await attempt(app.client(), 'anna', PASSWORD)).status, 401);
  await app.login('anna', 'ein-neues-passwort');
});

test('guessing the current password is throttled too', async (t) => {
  const app = await startKita(t);
  const anna = await app.login('anna');
  const guess = () => anna('POST', '/api/password',
    { currentPassword: 'falsch-falsch', newPassword: 'ein-neues-passwort' });
  for (let i = 0; i < 5; i += 1) assert.equal((await guess()).status, 400);
  assert.equal((await guess()).status, 429);
});

test('deactivation and a reset password end the sessions of that person', async (t) => {
  const app = await startKita(t);
  const leitung = await app.login('leitung');
  const anna = await app.login('anna');
  const ben = await app.login('ben');
  await leitung('PATCH', `/api/users/${app.users.anna.id}`, { active: false });
  await leitung('PATCH', `/api/users/${app.users.ben.id}`, { password: 'zurueckgesetzt-1' });
  assert.equal((await anna('GET', '/api/me')).status, 401);
  assert.equal((await ben('GET', '/api/me')).status, 401);
  // Reactivating does not bring the old session back.
  await leitung('PATCH', `/api/users/${app.users.anna.id}`, { active: true });
  assert.equal((await anna('GET', '/api/me')).status, 401);
});

test('changing requests need JSON and, if sent, the own origin', async (t) => {
  const app = await startKita(t);
  const leitung = await app.login('leitung');
  const logout = (headers) => leitung('POST', '/api/logout', undefined, headers);
  assert.equal((await logout({ 'Content-Type': 'text/plain' })).status, 400);
  assert.equal((await logout({ 'Content-Type': 'application/x-www-form-urlencoded' })).status, 400);
  assert.equal((await logout({ Origin: 'http://boese.example' })).status, 403);
  assert.equal((await logout({ Origin: 'null' })).status, 403);
  assert.equal((await logout({ Origin: `https://127.0.0.1:${app.port}` })).status, 403);
  assert.equal((await leitung('DELETE', '/api/entries/1', undefined,
    { 'Content-Type': 'text/plain' })).status, 400);
  assert.equal((await leitung('GET', '/api/me')).status, 200);
  const own = { Origin: app.url, 'Content-Type': 'application/json; charset=utf-8' };
  assert.equal((await logout(own)).status, 204);
});

test('unreadable bodies and unknown addresses are rejected politely', async (t) => {
  const app = await startKita(t);
  const client = app.client();
  const notAnObject = 'Die Anfrage muss ein JSON-Objekt sein.';
  // Valid JSON objects except for their size: the limit is 64 KiB.
  const tooLarge = (username) => JSON.stringify({ username, password: 'a'.repeat(70_000) });
  const cases = [
    ['{', 'Die Anfrage enthält kein gültiges JSON.'],
    ['[1]', notAnObject],
    ['[]', notAnObject],
    ['null', notAnObject],
    ['"text"', notAnObject],
    ['42', notAnObject],
    [tooLarge('anna'), 'Die Anfrage ist zu groß.'],
    [tooLarge('niemand'), 'Die Anfrage ist zu groß.'],
  ];
  for (const [body, error] of cases) {
    const response = await client('POST', '/api/login', body);
    assert.deepEqual([response.status, response.body.error], [400, error], body.slice(0, 20));
  }
  // The same checks apply to every changing request, not only to the login.
  const anna = await app.login('anna');
  const entries = `/api/users/${app.users.anna.id}/entries`;
  const entryCases = [['[]', notAnObject], [tooLarge('anna'), 'Die Anfrage ist zu groß.']];
  for (const [body, error] of entryCases) {
    const response = await anna('POST', entries, body);
    assert.deepEqual([response.status, response.body.error], [400, error], body.slice(0, 20));
  }
  assert.equal((await client('GET', '/api/nichts')).status, 404);
  assert.equal((await client('GET', '/api/login')).status, 404);
});

test('API responses carry the security headers and are not cached', async (t) => {
  const app = await startKita(t);
  const { headers } = await app.client()('GET', '/api/me');
  assert.equal(headers.get('content-security-policy'), "default-src 'self'");
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('cache-control'), 'no-store');
});
