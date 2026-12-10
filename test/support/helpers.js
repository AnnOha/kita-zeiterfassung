import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createApp } from '../../server/app.js';
import { openDatabase } from '../../server/db.js';
import { createAccount } from '../../server/services/accounts.js';
import { newUser } from '../../server/validate.js';

export const PASSWORD = 'test-passwort-123';

export const weekdays = [1, 2, 3, 4, 5].map(
  (weekday) => ({ weekday, start: '08:00', end: '16:30' }),
);

// A running app on an in-memory database with a clock the test controls.
// The clock starts on Wednesday, 18 March 2026, at noon.
export async function startApp(t, { distDir = 'no-dist-folder' } = {}) {
  const db = openDatabase(':memory:');
  let time = new Date(2026, 2, 18, 12, 0);
  const server = createServer(createApp({ db, state: 'NI', distDir, now: () => time }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}`;
  t.after(() => {
    server.closeAllConnections();
    server.close();
    db.close();
  });

  // One browser: it remembers its session cookie.
  function client() {
    let cookie = '';
    return async function request(method, path, body, headers = {}) {
      const response = await fetch(url + path, {
        method,
        headers: {
          ...(method !== 'GET' && { 'Content-Type': 'application/json' }),
          ...(cookie && { Cookie: cookie }),
          ...headers,
        },
        body: typeof body === 'object' ? JSON.stringify(body) : body,
      });
      cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
      const text = await response.text();
      return {
        status: response.status,
        headers: response.headers,
        body: text ? JSON.parse(text) : null,
      };
    };
  }

  return {
    db,
    url,
    port,
    client,
    advanceMinutes(minutes) {
      time = new Date(time.getTime() + minutes * 60_000);
    },
    createUser(username, overrides) {
      return createAccount(db, newUser({
        username,
        displayName: username,
        role: 'mitarbeiter',
        password: PASSWORD,
        vacationDays: 30,
        startDate: '2026-01-01',
        days: weekdays,
        ...overrides,
      }));
    },
    async login(username, password = PASSWORD) {
      const request = client();
      const response = await request('POST', '/api/login', { username, password });
      assert.equal(response.status, 200, `login of ${username}`);
      return request;
    },
  };
}

// An app with one account per role and a second employee.
export async function startKita(t) {
  const app = await startApp(t);
  const users = {
    leitung: app.createUser('leitung', { role: 'leitung' }),
    traeger: app.createUser('traeger', { role: 'traeger', days: [] }),
    anna: app.createUser('anna'),
    ben: app.createUser('ben'),
  };
  return { ...app, users };
}

export const workBody = (overrides) => ({
  date: '2026-03-16', start: '08:00', end: '16:30', breakMin: 30, note: '', ...overrides,
});
