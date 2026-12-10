import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { verifyPassword } from '../server/auth/passwords.js';
import { createSession } from '../server/auth/sessions.js';
import { addDays, localDate } from '../server/calc/dates.js';
import { openDatabase } from '../server/db.js';
import { createAccount } from '../server/services/accounts.js';
import { overviewRows } from '../server/services/reports.js';
import { listRules } from '../server/store/schedules.js';
import { findCredentials, listUsers } from '../server/store/users.js';
import { newUser } from '../server/validate.js';

function temporaryDatabase(t) {
  const folder = mkdtempSync(join(tmpdir(), 'kita-script-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return join(folder, 'kita.db');
}

function run(script, dbPath, { args = [], input } = {}) {
  const file = fileURLToPath(new URL(`../server/${script}`, import.meta.url));
  return spawnSync(process.execPath, [file, ...args], {
    env: { ...process.env, KITA_DB: dbPath }, input, encoding: 'utf8',
  });
}

test('seed refuses to overwrite and creates the expected test data', (t) => {
  const dbPath = temporaryDatabase(t);
  const first = run('seed.js', dbPath);
  assert.equal(first.status, 0, first.stderr);
  const second = run('seed.js', dbPath);
  assert.equal(second.status, 1);
  assert.match(second.stderr, /--reset/);
  const reset = run('seed.js', dbPath, { args: ['--reset'] });
  assert.equal(reset.status, 0, reset.stderr);

  const db = openDatabase(dbPath);
  const column = (sql) => db.prepare(sql).all().map((row) => row.value);
  const users = listUsers(db);
  const julia = users.find((user) => user.username === 'julia');
  const juliasRule = listRules(db, julia.id)[0];
  const types = column('SELECT DISTINCT type AS value FROM entries ORDER BY 1');
  const actions = column('SELECT DISTINCT action AS value FROM audit_log ORDER BY 1');
  const meetings = column("SELECT note AS value FROM entries WHERE note = 'Dienstbesprechung'");
  const today = localDate(new Date());
  const missing = [addDays(today, -31), today]
    .flatMap((day) => overviewRows(db, day.slice(0, 7), { today, state: 'NW' }))
    .reduce((total, row) => total + row.missingDays, 0);
  // Windows cannot delete the temporary folder while the database is open.
  db.close();

  assert.deepEqual(users.map((user) => user.role).sort(),
    ['leitung', 'mitarbeiter', 'mitarbeiter', 'mitarbeiter', 'traeger']);
  assert.deepEqual(juliasRule.days.filter((day) => day.start).map((day) => day.weekday),
    [1, 2, 3, 4]);
  assert.deepEqual(types, ['sick', 'vacation', 'work']);
  assert.deepEqual(actions, ['create', 'delete', 'update']);
  assert.ok(meetings.length > 0);
  assert.ok(missing >= 1);
});

test('setup creates the first Leitung account and only the first', (t) => {
  const dbPath = temporaryDatabase(t);
  const answers = [
    'Chefin', 'Erika Beispiel', 'kurz', 'ein-sicheres-passwort', 'ein-sicheres-passwort',
    '', '2026-01-05', '90', '08:00-16:30', '08:00-16:30', '8 bis 4', '08:00-14:00', '', '',
  ];
  const result = run('setup.js', dbPath, { input: `${answers.join('\n')}\n` });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Das Passwort muss/);

  const db = openDatabase(dbPath);
  const [user] = listUsers(db);
  const [rule] = listRules(db, user.id);
  db.close();
  assert.equal(user.username, 'chefin');
  assert.equal(user.role, 'leitung');
  assert.equal(user.vacationDays, 30);
  assert.equal(user.openingBalanceMin, 90);
  assert.deepEqual(rule.days.map((day) => day.end),
    ['16:30', '16:30', '14:00', null, null, null, null]);

  const again = run('setup.js', dbPath, { input: '' });
  assert.equal(again.status, 1);
  assert.match(again.stderr, /Leitungs-Konto/);
});

test('setup replaces a forgotten password and ends the sessions of that account', (t) => {
  const dbPath = temporaryDatabase(t);
  let db = openDatabase(dbPath);
  const account = (username) => createAccount(db, newUser({
    username, displayName: username, role: 'leitung', password: 'das-alte-passwort',
    vacationDays: 30, startDate: '2026-01-01', days: [],
  }));
  const [forgetful, other] = [account('chefin'), account('vertretung')];
  for (const user of [forgetful, other]) createSession(db, user.id, new Date());
  db.close();

  const reset = (args, input = '') => run('setup.js', dbPath, { args, input });
  const unknown = reset(['--reset-password', 'niemand']);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /gibt es nicht/);
  assert.equal(reset(['--reset-password']).status, 1);
  const aborted = reset(['--reset-password', 'chefin'], 'ein-neues-passwort\n');
  assert.equal(aborted.status, 1);
  const done = reset(['--reset-password', 'Chefin'], 'ein-neues-passwort\nein-neues-passwort\n');
  assert.equal(done.status, 0, done.stdout + done.stderr);

  db = openDatabase(dbPath);
  const accepts = (username, password) =>
    verifyPassword(password, findCredentials(db, username).passwordHash);
  const passwords = [
    accepts('chefin', 'ein-neues-passwort'),
    accepts('chefin', 'das-alte-passwort'),
    accepts('vertretung', 'das-alte-passwort'),
  ];
  const sessions = db.prepare('SELECT user_id FROM sessions').all().map((row) => row.user_id);
  db.close();
  assert.deepEqual(passwords, [true, false, true]);
  assert.deepEqual(sessions, [other.id]);
});
