import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { verifyPassword } from '../server/auth/passwords.js';
import { createSession } from '../server/auth/sessions.js';
import { holidayName } from '../server/calc/holidays.js';
import { loadConfig } from '../server/config.js';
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

// config.json names Lower Saxony; the scripts use it.
const STATE = 'NI';

test('the configured state is Lower Saxony', () => {
  assert.equal(loadConfig({}).state, STATE);
});

test('seed refuses to overwrite and creates the expected test data', (t) => {
  const dbPath = temporaryDatabase(t);
  // A fixed day keeps the data the same on every run: from 1 August to 20 November 2025.
  const today = '2025-11-20';
  const seed = (...args) => run('seed.js', dbPath, { args: [`--today=${today}`, ...args] });
  const first = seed();
  assert.equal(first.status, 0, first.stderr);
  const second = seed();
  assert.equal(second.status, 1);
  assert.match(second.stderr, /--reset/);

  const db = openDatabase(dbPath);
  const column = (sql, ...params) => db.prepare(sql).all(...params).map((row) => row.value);
  const users = listUsers(db);
  const julia = users.find((user) => user.username === 'julia');
  const juliasRule = listRules(db, julia.id)[0];
  const types = column('SELECT DISTINCT type AS value FROM entries ORDER BY 1');
  const actions = column('SELECT DISTINCT action AS value FROM audit_log ORDER BY 1');
  const meetings = column("SELECT note AS value FROM entries WHERE note = 'Dienstbesprechung'");
  const notes = column("SELECT DISTINCT note AS value FROM entries WHERE note <> '' ORDER BY 1");
  const entriesOn = (date) => column('SELECT id AS value FROM entries WHERE date = ?', date);
  const missing = ['2025-10', '2025-11']
    .flatMap((month) => overviewRows(db, month, { today, state: STATE }))
    .reduce((total, row) => total + row.missingDays, 0);
  const [earliest] = column('SELECT MIN(date) AS value FROM entries');
  const onReformationDay = entriesOn('2025-10-31');
  const onThursdayBefore = entriesOn('2025-10-30');
  // Windows cannot delete the temporary folder while the database is open.
  db.close();

  assert.deepEqual(users.map((user) => user.role).sort(),
    ['leitung', 'mitarbeiter', 'mitarbeiter', 'mitarbeiter', 'traeger']);
  assert.deepEqual(juliasRule.days.filter((day) => day.start).map((day) => day.weekday),
    [1, 2, 3, 4]);
  assert.equal(earliest, '2025-08-01');
  assert.deepEqual(types, ['sick', 'vacation', 'work']);
  assert.deepEqual(actions, ['create', 'delete', 'update']);
  assert.ok(meetings.length > 0);
  assert.deepEqual(notes,
    ['Abholung verspätet', 'Dienstbesprechung', 'Elterngespräch', 'krank nach Hause gegangen']);
  assert.ok(missing >= 1);
  // Friday 31 October 2025 is Reformationstag in Lower Saxony (not in North Rhine-Westphalia):
  // nobody works or takes a day off on it, unlike on the Thursday before.
  assert.equal(holidayName('2025-10-31', STATE), 'Reformationstag');
  assert.deepEqual(onReformationDay, []);
  assert.ok(onThursdayBefore.length >= 3);
});

test('seed --reset keeps the old database under a dated name', (t) => {
  const dbPath = temporaryDatabase(t);
  const first = run('seed.js', dbPath);
  assert.equal(first.status, 0, first.stderr);
  let db = openDatabase(dbPath);
  db.prepare("UPDATE users SET display_name = 'Echte Daten' WHERE username = 'anna'").run();
  db.close();
  // Files SQLite may leave next to the database belong to it.
  writeFileSync(`${dbPath}-wal`, 'wal of the old database');
  writeFileSync(`${dbPath}-shm`, 'shm of the old database');

  const reset = run('seed.js', dbPath, { args: ['--reset'] });
  assert.equal(reset.status, 0, reset.stderr);
  const backups = readdirSync(dirname(dbPath)).filter((name) => name.endsWith('.bak'));
  assert.equal(backups.length, 1);
  assert.match(backups[0], /^kita\.db\.\d{8}-\d{6}\.bak$/);
  const backup = join(dirname(dbPath), backups[0]);
  assert.ok(reset.stdout.includes(backup), reset.stdout);
  assert.equal(readFileSync(`${backup}-wal`, 'utf8'), 'wal of the old database');
  assert.equal(readFileSync(`${backup}-shm`, 'utf8'), 'shm of the old database');
  assert.ok(!existsSync(`${dbPath}-wal`) && !existsSync(`${dbPath}-shm`));

  rmSync(`${backup}-wal`);
  rmSync(`${backup}-shm`);
  const name = (path) => {
    db = openDatabase(path);
    const row = db.prepare("SELECT display_name FROM users WHERE username = 'anna'").get();
    db.close();
    return row.display_name;
  };
  assert.equal(name(backup), 'Echte Daten');
  assert.equal(name(dbPath), 'Anna Lindner');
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
