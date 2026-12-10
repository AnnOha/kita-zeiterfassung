// npm run setup creates the first Leitung account for real use; everyone else is added in the app.
// npm run setup -- --reset-password <username> replaces a forgotten password.
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { localDate } from './calc/dates.js';
import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { HttpError } from './http/errors.js';
import { createAccount, updateAccount } from './services/accounts.js';
import { findCredentials, findUser, listUsers } from './store/users.js';
import {
  date, newPassword, newUser, normalizeUsername, scheduleDays, userChanges,
} from './validate.js';

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const RESET_OPTION = '--reset-password';

const { dbPath } = loadConfig();
const db = openDatabase(dbPath);

function abort(...messages) {
  for (const message of messages) console.error(message);
  process.exit(1);
}

let hidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const terminal = Boolean(process.stdin.isTTY);
const input = createInterface({ input: process.stdin, output, terminal });
const lines = input[Symbol.asyncIterator]();

async function ask(question, { secret = false } = {}) {
  input.setPrompt(question);
  input.prompt();
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  if (done) abort('\nEinrichtung abgebrochen.');
  return value;
}

// Repeats the question until parse accepts the answer.
async function askFor(question, parse, options) {
  for (;;) {
    const answer = await ask(question, options);
    try {
      return parse(answer);
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      console.log(error.message);
    }
  }
}

const field = (name, convert = (text) => text.trim()) =>
  (text) => userChanges({ [name]: convert(text) })[name];
const numberOr = (fallback) => (text) => (text.trim() === '' ? fallback : Number(text));

async function askPassword() {
  for (;;) {
    const first = await askFor('Passwort (mindestens 10 Zeichen): ', newPassword, { secret: true });
    if (await ask('Passwort wiederholen: ', { secret: true }) === first) return first;
    console.log('Die Eingaben stimmen nicht überein.');
  }
}

function parseHours(weekday, text) {
  const [start = null, end = null] = text.trim() === ''
    ? []
    : text.split('-').map((part) => part.trim());
  return scheduleDays([{ weekday, start, end }])[weekday - 1];
}

async function createFirstLeitung() {
  if (listUsers(db).some((user) => user.role === 'leitung')) {
    abort(
      `In ${dbPath} gibt es schon ein Leitungs-Konto.`,
      `Passwort vergessen: npm run setup -- ${RESET_OPTION} <benutzername>`,
      'Enthält die Datei nur Testdaten, bitte umbenennen und die Einrichtung erneut starten.',
    );
  }
  console.log('Erstes Leitungs-Konto anlegen\n');
  const account = { role: 'leitung' };
  account.username = await askFor('Benutzername: ', field('username'));
  account.displayName = await askFor('Vor- und Nachname: ', field('displayName'));
  account.password = await askPassword();
  account.vacationDays = await askFor('Urlaubstage pro Jahr [30]: ',
    field('vacationDays', numberOr(30)));
  account.startDate = await askFor('Zeiterfassung ab (JJJJ-MM-TT) [heute]: ',
    (text) => date(text.trim() || localDate(new Date()), 'Startdatum'));
  account.openingBalanceMin = await askFor('Stundenstand zu Beginn in Minuten [0]: ',
    field('openingBalanceMin', numberOr(0)));
  account.days = [];
  for (const [index, name] of WEEKDAYS.entries()) {
    account.days.push(await askFor(`${name} (z. B. 08:00-16:30, leer = frei): `,
      (text) => parseHours(index + 1, text)));
  }
  createAccount(db, newUser(account));
  console.log('\nKonto angelegt. Die App startet mit: npm start');
}

async function resetPassword(username) {
  const found = findCredentials(db, normalizeUsername(username));
  if (!found) {
    abort('Dieses Konto gibt es nicht.',
      `Aufruf: npm run setup -- ${RESET_OPTION} <benutzername>`);
  }
  const password = await askPassword();
  const now = new Date();
  updateAccount(db, findUser(db, found.id), { password },
    { actor: { id: null, displayName: 'Server-PC (npm run setup)' }, today: localDate(now), now });
  console.log('\nPasswort geändert. Offene Anmeldungen dieses Kontos sind beendet.');
}

const option = process.argv.indexOf(RESET_OPTION);
if (option === -1) await createFirstLeitung();
else await resetPassword(process.argv[option + 1]);
input.close();
db.close();
