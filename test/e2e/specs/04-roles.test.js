// Wer darf was sehen: Mitarbeiter nur den eigenen Monat; Träger sieht alle, druckt, ändert nichts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, expectNoConsoleProblems, journey, localToday, monthOf, monthTitle,
} from '../lib/app.js';
import { stepToMonth, SUMMARY, waitForMonth } from '../lib/month.js';

const thisMonth = monthOf(localToday());

async function idsByName(ctx) {
  const api = await ctx.stack.api('leitung');
  const { users } = await api.get('/users');
  return Object.fromEntries(users.map((user) => [user.displayName, user.id]));
}

const NAV = { role: 'navigation', name: 'Bereiche' };

journey('Rollen und Rechte', (ctx) => {
  test('Mitarbeiter erreicht weder fremde Monate noch Team oder Personen', async () => {
    const ids = await idsByName(ctx);
    const anna = ids['Anna Lindner'];
    const page = await ctx.signIn('mehmet');
    await waitForMonth(page, thisMonth);

    assert.equal(await page.count({ role: 'link', name: 'Team', within: NAV }), 0, 'kein Link „Team“');
    assert.equal(await page.count({ role: 'link', name: 'Personen', within: NAV }), 0, 'kein Link „Personen“');

    // Typed addresses lead back to the own month, without showing anything of Anna.
    for (const hash of [`#/team/${anna}`, `#/team/${anna}/${thisMonth}`, '#/team', '#/personen',
      `#/personen/${anna}`, '#/personen/neu', `#/verlauf/${anna}/${thisMonth}`]) {
      await page.setHash(hash);
      await page.waitFor({ role: 'heading', level: 1, name: new RegExp(`${monthTitle(thisMonth)}$`) });
      await page.waitForText('Mehmet Kaya');
      assert.ok(!(await page.visibleText()).includes('Anna Lindner'), `${hash} zeigt Anna Lindner`);
      const hashNow = await page.evaluate(() => location.hash);
      assert.ok(!hashNow.includes(String(anna)) && !hashNow.includes('personen'), `${hash} bleibt auf ${hashNow}`);
    }

    // The server refuses as well (the browser session of the page is used).
    const statuses = await page.evaluate(async ([id, month]) => Promise.all([
      `/api/users/${id}/month/${month}`, `/api/users/${id}/history?month=${month}`, '/api/users', `/api/overview?month=${month}`,
    ].map(async (url) => (await fetch(url)).status)), [anna, thisMonth]);
    assert.deepEqual(statuses, [403, 403, 403, 403]);
    page.takeConsoleProblems();
    await page.close();
  });

  test('Träger sieht alle im Team, ohne eigene Zeiten und ohne Träger-Konten', async () => {
    const page = await ctx.signIn('traeger');
    await page.waitFor({ role: 'heading', level: 1, name: new RegExp(`^Team.*${monthTitle(thisMonth)}`) });
    const table = { role: 'table' };
    for (const name of ['Anna Lindner', 'Mehmet Kaya', 'Julia Sommer', 'Sabine Berger']) {
      await page.waitFor({ role: 'link', name: new RegExp(name), within: table });
    }
    assert.ok(!(await page.visibleText(table)).includes('Thomas Reinholt'), 'Träger nicht in der Tabelle');
    assert.equal(await page.count({ role: 'link', name: 'Mein Monat', within: NAV }), 0);
    assert.equal(await page.count({ role: 'link', name: 'Personen', within: NAV }), 0);

    for (const hash of ['#/monat', '#/personen', '#/personen/neu']) {
      await page.setHash(hash);
      await page.waitFor({ role: 'heading', level: 1, name: /^Team/ });
    }
    await expectNoConsoleProblems(page, 'Team (Träger)');
    await page.close();
  });

  test('Träger öffnet einen Monat: nur ansehen und drucken, nichts ändern', async () => {
    const page = await ctx.signIn('traeger');
    await page.click({ role: 'link', name: /Anna Lindner/, within: { role: 'table' } });
    await waitForMonth(page, thisMonth);
    await page.waitForText('Anna Lindner');
    await page.waitForText(/Nur ansehen/);

    const changing = /Wie geplant|eintragen|ändern|löschen|Andere Zeit|Weitere Zeit|Speichern/i;
    assert.equal(await page.count({ role: 'button', name: changing }), 0,
      `Bedienelemente zum Ändern sichtbar: ${await page.evaluate((source) => [...document.querySelectorAll('button')]
        .map((b) => b.getAttribute('aria-label') || b.textContent.trim()).filter((t) => new RegExp(source, 'i').test(t)).join(', '), changing.source)}`);

    // Also in an earlier month, where Anna has entries, and in the change history.
    const previous = addMonths(thisMonth, -1);
    await stepToMonth(page, thisMonth, previous);
    assert.equal(await page.count({ role: 'button', name: changing }), 0, 'Vormonat: Bedienelemente zum Ändern');
    await page.click({ role: 'link', name: 'Änderungsverlauf' });
    await page.waitFor({ role: 'heading', level: 1, name: /^Änderungen/ });
    await page.waitForText(/neu eingetragen/);
    await page.back();
    await waitForMonth(page, previous);

    // Printing: the button calls the browser's print, and the print layout shows the timesheet.
    await page.evaluate(() => {
      window.__printed = 0;
      window.print = () => { window.__printed += 1; };
    });
    await page.click({ role: 'button', name: 'Drucken', nth: 0 });
    assert.equal(await page.evaluate(() => window.__printed), 1, 'Drucken ruft window.print() auf');

    await page.emulateMedia('print');
    await page.waitForText('Arbeitszeitnachweis');
    const printed = await page.visibleText();
    assert.match(printed, /Anna Lindner/);
    assert.match(printed, new RegExp(monthTitle(previous)));
    assert.match(printed, /Unterschrift/);
    assert.ok(!/Abmelden/.test(printed), 'Navigation erscheint nicht im Ausdruck');
    await page.emulateMedia('');

    // The server refuses changes by the Träger.
    const api = await ctx.stack.api('traeger');
    const ids = await idsByName(ctx);
    const refused = await api.request('POST', `/users/${ids['Anna Lindner']}/entries`, {
      date: `${previous}-03`, start: '08:00', end: '09:00', breakMin: 0, note: '',
    });
    assert.equal(refused.status, 403);
    await expectNoConsoleProblems(page, 'Monat (Träger)');
    await page.close();
  });

  test('Team-Übersicht lässt sich drucken', async () => {
    const page = await ctx.signIn('traeger');
    await page.waitFor({ role: 'heading', level: 1, name: /^Team/ });
    await page.waitFor({ role: 'link', name: /Anna Lindner/, within: { role: 'table' } });
    await page.evaluate(() => {
      window.__printed = 0;
      window.print = () => { window.__printed += 1; };
    });
    await page.click({ role: 'button', name: 'Drucken' });
    assert.equal(await page.evaluate(() => window.__printed), 1);
    await page.emulateMedia('print');
    const printed = await page.visibleText();
    assert.match(printed, /Anna Lindner/);
    assert.match(printed, /Kita Sonnenschein/);
    await page.emulateMedia('');
    await expectNoConsoleProblems(page, 'Team drucken');
    await page.close();
  });

  test('Summary des Monats wird für Träger angezeigt', async () => {
    const page = await ctx.signIn('traeger');
    await page.click({ role: 'link', name: /Julia Sommer/, within: { role: 'table' } });
    await waitForMonth(page, thisMonth);
    await page.waitForText('Stundenstand', { within: SUMMARY });
    await page.waitForText(/Resturlaub/, { within: SUMMARY });
    await page.close();
  });
});
