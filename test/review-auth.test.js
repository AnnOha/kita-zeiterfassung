import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startKita } from './support/helpers.js';

const code = async (request) => {
  const response = await request('GET', '/api/me');
  assert.equal(response.status, 401);
  return response.body.code;
};

test('every 401 names its reason', async (t) => {
  const app = await startKita(t);
  assert.equal(await code(app.client()), 'unauthenticated');
  const failed = await app.client()('POST', '/api/login', { username: 'anna', password: 'nein' });
  assert.deepEqual([failed.status, failed.body.code], [401, 'unauthenticated']);

  const leitung = await app.login('leitung');
  const anna = await app.login('anna');
  const ben = await app.login('ben');
  await leitung('PATCH', `/api/users/${app.users.anna.id}`, { active: false });
  await leitung('PATCH', `/api/users/${app.users.ben.id}`, { password: 'zurueckgesetzt-1' });
  assert.equal(await code(anna), 'deactivated');
  assert.equal(await code(ben), 'password-changed');

  const loggedOut = await app.login('leitung');
  await loggedOut('POST', '/api/logout');
  assert.equal(await code(loggedOut), 'unauthenticated');

  app.advanceMinutes(31);
  assert.equal(await code(leitung), 'expired');
  // Someone else logging in clears expired sessions; the reason is still known.
  const idle = await app.login('leitung');
  app.advanceMinutes(31);
  await app.login('leitung');
  assert.equal(await code(idle), 'expired');
});
