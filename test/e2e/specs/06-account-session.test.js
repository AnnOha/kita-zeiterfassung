// Passwort ändern, Abmelden nach Leerlauf oder abgelaufener Sitzung, und nach dem Abmelden ist
// nichts mehr von der vorigen Person zu sehen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, expectNoConsoleProblems, isFaviconProblem, journey, localToday, login, logout, monthOf,
  PHONE,
} from '../lib/app.js';
import { stepToMonth, waitForMonth } from '../lib/month.js';

const thisMonth = monthOf(localToday());
const LOGIN_BUTTON = { role: 'button', name: 'Anmelden' };

async function openAccount(page) {
  // Desktop: the name in the navigation; phone: the tab "Konto".
  await page.click({ role: 'link', name: /^(Konto|Anna Lindner)/, within: { role: 'navigation', name: 'Bereiche' } });
  await page.waitFor({ role: 'heading', level: 1, name: 'Konto' });
}

journey('Konto und Sitzung', (ctx) => {
  test('Passwort ändern: Prüfungen, Erfolg, altes Passwort gilt nicht mehr, andere Sitzung endet', async () => {
    const other = await ctx.signIn('anna');
    const page = await ctx.signIn('anna');
    await openAccount(page);
    const form = { role: 'region', name: 'Passwort ändern' };

    await page.fill({ name: 'Bisheriges Passwort', within: form }, 'Sonnenschein-Test');
    await page.fill({ name: 'Neues Passwort', within: form }, 'Neues-Passwort-2027');
    await page.fill({ name: 'Neues Passwort noch einmal', within: form }, 'Neues-Passwort-2028');
    await page.click({ role: 'button', name: 'Passwort ändern', within: form });
    await page.waitForText(/nicht gleich/, { within: { role: 'alert' } });

    await page.fill({ name: 'Neues Passwort', within: form }, 'kurz');
    await page.fill({ name: 'Neues Passwort noch einmal', within: form }, 'kurz');
    await page.click({ role: 'button', name: 'Passwort ändern', within: form });
    await page.waitForText(/10 bis 200 Zeichen/, { within: { role: 'alert' } });

    await page.fill({ name: 'Bisheriges Passwort', within: form }, 'falsch-falsch-falsch');
    await page.fill({ name: 'Neues Passwort', within: form }, 'Neues-Passwort-2027');
    await page.fill({ name: 'Neues Passwort noch einmal', within: form }, 'Neues-Passwort-2027');
    await page.click({ role: 'button', name: 'Passwort ändern', within: form });
    await page.waitFor({ role: 'alert' });
    // Still signed in after a wrong current password.
    await page.waitFor({ role: 'heading', level: 1, name: 'Konto' });

    await page.fill({ name: 'Bisheriges Passwort', within: form }, 'Sonnenschein-Test');
    await page.fill({ name: 'Neues Passwort', within: form }, 'Neues-Passwort-2027');
    await page.fill({ name: 'Neues Passwort noch einmal', within: form }, 'Neues-Passwort-2027');
    await page.click({ role: 'button', name: 'Passwort ändern', within: form });
    await page.waitForText('Passwort geändert');

    // The other open session of Anna is ended.
    await other.reload();
    await other.waitFor(LOGIN_BUTTON);
    await other.close();

    await logout(page);
    await page.fill('Benutzername', 'anna');
    await page.fill('Passwort', 'Sonnenschein-Test');
    await page.click(LOGIN_BUTTON);
    await page.waitFor({ role: 'alert' });
    await page.fill('Passwort', 'Neues-Passwort-2027');
    await page.click(LOGIN_BUTTON);
    await waitForMonth(page, thisMonth);
    await expectNoConsoleProblems(page, 'Passwort');
    await page.close();
  });

  test('nach 30 Minuten ohne Aktivität zurück zur Anmeldung (Uhr im Browser)', async () => {
    const page = await ctx.signIn('julia');
    await waitForMonth(page, thisMonth);
    // Let the page believe 31 minutes have passed; the app checks its idle timer regularly.
    await page.evaluate(() => {
      const realNow = Date.now.bind(Date);
      Date.now = () => realNow() + 31 * 60 * 1000;
    });
    await page.waitFor(LOGIN_BUTTON, { timeout: 15_000 });
    await page.waitForText(/abgemeldet/);
    assert.ok(!(await page.visibleText()).includes('Julia Sommer'), 'Name der Person noch sichtbar');
    await expectNoConsoleProblems(page, 'Leerlauf');
    await page.close();
  });

  test('abgelaufene Sitzung auf dem Server: nächste Aktion führt zur Anmeldung, danach zurück', async () => {
    const page = await ctx.signIn('julia');
    await waitForMonth(page, thisMonth);
    const previous = addMonths(thisMonth, -1);
    // The server's idle limit is 30 minutes; the session is aged in the database.
    const changed = ctx.stack.withDb((db) => db.prepare(
      'UPDATE sessions SET last_seen = last_seen - ? WHERE user_id = (SELECT id FROM users WHERE username = ?)',
    ).run(31 * 60 * 1000, 'julia').changes);
    assert.ok(changed > 0);

    await page.click({ role: 'link', name: new RegExp(`^${new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' }).format(new Date(`${previous}-01T00:00:00Z`))}`), within: { role: 'navigation', name: 'Monat wechseln' } });
    await page.waitFor(LOGIN_BUTTON);
    // The server answers the month request with the 401 the spec asks for, and the browser logs
    // every 4xx answer itself; no page can prevent that. This one request is the trigger of the
    // test, so it is expected here. Any other problem still fails.
    const expected401 = /status of 401 .*\/api\/users\/\d+\/month\//;
    const unexpected = page.takeConsoleProblems().filter((problem) => !expected401.test(problem.text) && !isFaviconProblem(problem));
    assert.deepEqual(unexpected.map((problem) => `${problem.kind}: ${problem.text}`), [], 'Konsolenfehler beim Ablaufen');
    await page.waitForText(/abgemeldet/);
    assert.ok(!(await page.visibleText()).includes('Julia Sommer'));

    // Signing in again leads back to where she was.
    await login(page, 'julia');
    await waitForMonth(page, previous);
    await expectNoConsoleProblems(page, 'Sitzung abgelaufen');
    await page.close();
  });

  test('nach dem Abmelden ist nichts von der vorigen Person zu sehen', async () => {
    const page = await ctx.newPage(PHONE);
    await page.goto(ctx.stack.url);
    await login(page, 'leitung');
    await waitForMonth(page, thisMonth);
    await stepToMonth(page, thisMonth, addMonths(thisMonth, -1));
    await logout(page);

    const leftovers = /Sabine Berger|Stundenstand|Resturlaub|Mein Monat|Personen/;
    assert.doesNotMatch(await page.visibleText(), leftovers);
    assert.equal(await page.evaluate(() => location.hash), '', 'Adresse enthält noch den Monat');
    await page.back();
    await page.waitFor(LOGIN_BUTTON);
    assert.doesNotMatch(await page.visibleText(), leftovers);
    await page.reload();
    await page.waitFor(LOGIN_BUTTON);
    assert.doesNotMatch(await page.visibleText(), leftovers);
    assert.equal(await page.evaluate(async () => (await fetch('/api/me')).status), 401);
    // The login fields are empty.
    assert.equal(await page.value({ role: 'field', name: 'Passwort' }), '');

    // The next person starts on her own month.
    await login(page, 'julia');
    await waitForMonth(page, thisMonth);
    await page.waitForText('Julia Sommer');
    assert.doesNotMatch(await page.visibleText(), /Sabine Berger/);
    await expectNoConsoleProblems(page, 'Abmelden');
    await page.close();
  });
});
