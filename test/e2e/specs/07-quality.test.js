// Jede Ansicht jeder Rolle: keine Konsolen- oder CSP-Fehler, und bei 390 px Breite kein
// waagerechtes Scrollen. Auch die wichtigsten Dialoge werden geöffnet.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, DESKTOP, expectNoHorizontalScroll, isFaviconProblem, journey, localToday, login,
  monthOf, PHONE,
} from '../lib/app.js';

const thisMonth = monthOf(localToday());
const previousMonth = addMonths(thisMonth, -1);

// Waits until the screen has finished loading: an h1 is shown and no loading text is left.
async function settle(page) {
  await page.waitFor({ role: 'heading', level: 1 }, { timeout: 10_000 });
  await page.waitForNoText(/Wird geladen/, { timeout: 10_000 });
}

function screensFor(role, ids) {
  const own = ids.self;
  const anna = ids['Anna Lindner'];
  const month = [
    { name: 'Mein Monat', hash: '#/monat' },
    { name: 'Mein Monat (Vormonat)', hash: `#/monat/${previousMonth}` },
    { name: 'Mein Verlauf', hash: `#/verlauf/${own}/${previousMonth}` },
    { name: 'Konto', hash: '#/passwort' },
  ];
  const team = [
    { name: 'Team', hash: '#/team' },
    { name: 'Monat von Anna', hash: `#/team/${anna}/${previousMonth}` },
    { name: 'Verlauf von Anna', hash: `#/verlauf/${anna}/${previousMonth}` },
    { name: 'Konto', hash: '#/passwort' },
  ];
  const people = [
    { name: 'Personen', hash: '#/personen' },
    { name: 'Neue Person', hash: '#/personen/neu' },
    { name: 'Person Anna', hash: `#/personen/${anna}` },
  ];
  if (role === 'mitarbeiter') return month;
  if (role === 'traeger') return team;
  return [...month, ...team, ...people];
}

// Dialogs that are opened on a screen, by the button that opens them.
const DIALOGS = {
  'Mein Monat (Vormonat)': [
    { button: { role: 'button', name: 'Urlaub oder Krank eintragen' } },
    { button: { role: 'button', name: /^(Zeit|Weitere Zeit|Andere Zeit)\b.*eintragen$/, nth: 0 } },
  ],
  Personen: [{ button: { role: 'button', name: 'Zeitraum eintragen' } }],
  'Person Anna': [{ button: { role: 'button', name: 'Konto deaktivieren' } }],
};

async function visitAll(ctx, username, role, viewport) {
  const api = await ctx.stack.api('leitung');
  const { users } = await api.get('/users');
  const ids = Object.fromEntries(users.map((user) => [user.displayName, user.id]));
  ids.self = users.find((user) => user.username === username).id;

  const page = await ctx.newPage(viewport);
  const problems = [];
  const collect = (where) => {
    for (const problem of page.takeConsoleProblems()) {
      if (!isFaviconProblem(problem)) problems.push(`${where}: ${problem.kind}: ${problem.text}`);
    }
  };
  const overflows = [];
  const measure = async (where) => {
    if (viewport.width > 400) return;
    try {
      await expectNoHorizontalScroll(page, where);
    } catch (error) {
      overflows.push(error.message);
    }
  };

  await page.goto(ctx.stack.url);
  await page.waitFor({ role: 'button', name: 'Anmelden' });
  await measure('Anmeldung');
  collect('Anmeldung');
  await login(page, username);

  for (const screen of screensFor(role, ids)) {
    await page.setHash(screen.hash);
    await settle(page);
    const hash = await page.evaluate(() => location.hash);
    assert.ok(hash.startsWith(screen.hash.split('/').slice(0, 2).join('/')), `${screen.name}: umgeleitet nach ${hash}`);
    await measure(screen.name);
    collect(screen.name);
    for (const dialog of DIALOGS[screen.name] ?? []) {
      await page.click(dialog.button);
      await page.waitFor({ role: 'dialog' });
      await measure(`${screen.name}, Dialog`);
      collect(`${screen.name}, Dialog`);
      await page.press('Escape');
      await page.waitForGone({ role: 'dialog' });
    }
  }
  await page.close();
  return { problems, overflows };
}

journey('Qualität auf allen Ansichten', (ctx) => {
  for (const [username, role] of [['anna', 'mitarbeiter'], ['leitung', 'leitung'], ['traeger', 'traeger']]) {
    for (const [label, viewport] of [['Desktop', DESKTOP], ['390 px', PHONE]]) {
      test(`${role}, ${label}: keine Konsolen-/CSP-Fehler${viewport === PHONE ? ', kein waagerechtes Scrollen' : ''}`, async () => {
        const { problems, overflows } = await visitAll(ctx, username, role, viewport);
        assert.deepEqual(problems, [], 'Konsolenfehler');
        assert.deepEqual(overflows, [], 'waagerechtes Scrollen');
      });
    }
  }

  test('Druckansicht des Monats bei 390 px ohne waagerechtes Scrollen auf dem Bildschirm', async () => {
    const page = await ctx.newPage(PHONE);
    await page.goto(ctx.stack.url);
    await login(page, 'anna');
    await settle(page);
    await page.emulateMedia('print');
    await page.waitForText('Arbeitszeitnachweis');
    await page.emulateMedia('');
    await expectNoHorizontalScroll(page, 'Mein Monat nach Druckansicht');
    await page.close();
  });

  test('Sicherheitskopfzeilen: CSP default-src self und nosniff auf der Seite', async () => {
    const response = await fetch(ctx.stack.url);
    assert.equal(response.headers.get('content-security-policy'), "default-src 'self'");
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  });

  test('kein 404 für /favicon.ico in der Konsole', async () => {
    const page = await ctx.newPage(DESKTOP);
    await page.goto(ctx.stack.url);
    await page.waitFor({ role: 'button', name: 'Anmelden' });
    await new Promise((resolve) => { setTimeout(resolve, 500); });
    const favicon = page.takeConsoleProblems().filter(isFaviconProblem).map((problem) => problem.text);
    assert.deepEqual(favicon, [], 'Der Browser fragt /favicon.ico an und bekommt 404 (kein <link rel="icon"> in web/index.html)');
    await page.close();
  });
});
