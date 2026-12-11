import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  ApiError, abortAll, api, errorMessage, InputError, setSignedOutHandler,
} from '../../web/src/lib/api.js';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  setSignedOutHandler(() => {});
});

const answer = (status, body) => async () => ({
  status, ok: status >= 200 && status < 300, json: async () => body,
});

test('a 401 reports the reason to the session', async () => {
  const reports = [];
  setSignedOutHandler((code, message) => reports.push([code, message]));
  globalThis.fetch = answer(401, { error: 'Dieses Konto ist deaktiviert.', code: 'deactivated' });
  await assert.rejects(api.get('/users'), (error) => error instanceof ApiError
    && error.status === 401 && error.code === 'deactivated');
  assert.deepEqual(reports, [['deactivated', 'Dieses Konto ist deaktiviert.']]);
});

test('an expected 401 (wrong password) does not sign out', async () => {
  let reported = false;
  setSignedOutHandler(() => { reported = true; });
  globalThis.fetch = answer(401, { error: 'Benutzername oder Passwort falsch.', code: 'unauthenticated' });
  await assert.rejects(api.post('/login', {}, { allowUnauthorized: true }), { status: 401 });
  assert.equal(reported, false);
});

test('errors carry field and weekday', async () => {
  globalThis.fetch = answer(400, { error: 'Bis: Liegt vor Von.', field: 'days', weekday: 3 });
  await assert.rejects(api.put('/users/1/schedule', {}), { field: 'days', weekday: 3, status: 400 });
});

test('requests of the person who left are aborted', async () => {
  globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  });
  const pending = api.get('/users/1/month/2026-12');
  abortAll();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('an own abort signal stops one request', async () => {
  globalThis.fetch = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason));
  });
  const controller = new AbortController();
  const pending = api.get('/users', { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('no connection', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(api.get('/me'), (error) => error.status === 0 && /Kita-WLAN/.test(error.message));
});

test('messages for the user', () => {
  assert.equal(errorMessage(new InputError('Bitte prüfen.', 'from')), 'Bitte prüfen.');
  assert.equal(errorMessage(new ApiError('Vom Server.', 409)), 'Vom Server.');
});

test('JSON body and answer', async () => {
  let sent;
  globalThis.fetch = async (url, options) => {
    sent = { url, ...options };
    return { status: 200, ok: true, json: async () => ({ entry: { id: 7 } }) };
  };
  assert.deepEqual(await api.post('/users/1/entries', { date: '2026-12-10' }), { entry: { id: 7 } });
  assert.equal(sent.url, '/api/users/1/entries');
  assert.equal(sent.headers['Content-Type'], 'application/json');
  assert.equal(sent.body, '{"date":"2026-12-10"}');
});
