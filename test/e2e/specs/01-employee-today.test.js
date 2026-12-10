// Mitarbeiterin: anmelden, heute mit einem Klick wie geplant eintragen, einen fehlenden Tag
// nachtragen und sehen, wie Stundenstand und Übertrag sich ändern.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, escapeRegExp, expectNoConsoleProblems, hm, journey, localToday, monthOf, monthTitle,
} from '../lib/app.js';
import {
  expectCarryIn, expectDayText, expectStand, quickButton, SUMMARY, stepToMonth, waitForMonth,
} from '../lib/month.js';

journey('Mitarbeiterin trägt ein und sieht ihr Stundenkonto', (ctx) => {
  test('falsches Passwort zeigt eine Meldung, richtiges führt zu „Mein Monat“', async () => {
    const page = await ctx.newPage();
    await page.goto(ctx.stack.url);
    await page.fill('Benutzername', 'mehmet');
    await page.fill('Passwort', 'falsches-passwort');
    await page.click({ role: 'button', name: 'Anmelden' });
    await page.waitFor({ role: 'alert' });
    assert.ok(!(await page.isVisible({ role: 'button', name: 'Abmelden' })), 'nicht angemeldet');

    await page.fill('Passwort', 'Sonnenschein-Test');
    await page.click({ role: 'button', name: 'Anmelden' });
    await waitForMonth(page, monthOf(localToday()));
    await page.waitForText('Mehmet Kaya');
    await page.waitFor({ role: 'link', name: 'Mein Monat' });
    await expectNoConsoleProblems(page, 'Anmeldung');
    await page.close();
  });

  test('heute mit einem Klick „Wie geplant eintragen“', async (t) => {
    const today = localToday();
    const api = await ctx.stack.api('mehmet');
    const month = await api.get(`/users/${api.user.id}/month/${monthOf(today)}`);
    const day = month.days.find((candidate) => candidate.date === today);
    if (day.status !== 'open' || !day.scheduled) {
      t.skip(`heute (${today}) ist für Mehmet kein offener Arbeitstag (${day.status})`);
      return;
    }

    const page = await ctx.signIn('mehmet');
    await waitForMonth(page, monthOf(today));
    const card = { role: 'region', name: /^Heute, / };
    await page.waitForText(`${day.scheduled.start}`, { within: card });
    await page.waitForText(`${hm(day.targetMin)}`, { within: card });

    await page.click({ role: 'button', name: 'Wie geplant eintragen', within: card });

    // One step: no dialog, the card turns into "Eingetragen" right away.
    await page.waitForText('Eingetragen', { within: card });
    await page.waitForText(`${hm(day.targetMin)} Std.`, { within: card });
    assert.equal(await page.count({ role: 'dialog' }), 0, 'kein Dialog für „wie geplant“');
    assert.equal(await page.count({ role: 'button', name: 'Wie geplant eintragen' }), 0);
    await page.waitForText(/Heute eingetragen/, { within: { role: 'status' } });

    const after = await api.get(`/users/${api.user.id}/month/${monthOf(today)}`);
    const booked = after.days.find((candidate) => candidate.date === today);
    assert.equal(booked.status, 'worked');
    assert.deepEqual(booked.entries.map(({ start, end }) => `${start}-${end}`), [`${day.scheduled.start}-${day.scheduled.end}`]);
    // Today as planned: credited equals target, so the balance stays the same.
    await expectStand(page, after.carryOutMin);
    await expectNoConsoleProblems(page, 'heute eintragen');
    await page.close();
  });

  test('fehlenden Tag nachtragen: Stundenstand und Übertrag steigen um das Tagessoll', async (t) => {
    const today = localToday();
    const thisMonth = monthOf(today);
    const api = await ctx.stack.api('mehmet');
    // The most recent missing day in this or the previous month.
    let missing = null;
    for (const month of [thisMonth, addMonths(thisMonth, -1)]) {
      const data = await api.get(`/users/${api.user.id}/month/${month}`);
      const days = data.days.filter((day) => day.status === 'missing');
      if (days.length) {
        missing = { day: days.at(-1), data };
        break;
      }
    }
    if (!missing) {
      t.skip('Mehmet hat keinen fehlenden Tag');
      return;
    }
    const { day, data } = missing;
    const month = monthOf(day.date);
    const nextMonth = addMonths(month, 1);
    const nextBefore = await api.get(`/users/${api.user.id}/month/${nextMonth}`);
    assert.equal(nextBefore.carryInMin, data.carryOutMin, 'Server: Übertrag = Stand des Vormonats');

    const page = await ctx.signIn('mehmet');
    await waitForMonth(page, thisMonth);
    if (month !== thisMonth) await stepToMonth(page, thisMonth, month);
    await expectStand(page, data.carryOutMin);
    await expectCarryIn(page, data.carryInMin);
    await expectDayText(page, day.date, 'Nicht eingetragen');
    if (month === thisMonth) await page.waitForText(/Tag(e)? fehl(t|en) noch/);

    await page.click(quickButton(day.date));
    const expected = data.carryOutMin + day.targetMin;
    await expectStand(page, expected);
    await expectDayText(page, day.date, `${day.scheduled.start}–${day.scheduled.end}`);
    // The month's own figure moves too.
    await page.waitForText(new RegExp(escapeRegExp(hm(data.totals.balanceMin + day.targetMin, { sign: true }))), { within: SUMMARY });

    // Next month starts with the new carry-over.
    await stepToMonth(page, month, nextMonth);
    await page.waitForText(new RegExp(`Übertrag(\\s+aus\\s+${monthTitle(month).split(' ')[0]})?`), { within: SUMMARY });
    await expectCarryIn(page, expected);
    assert.equal(nextBefore.carryInMin + day.targetMin, expected);
    await expectNoConsoleProblems(page, 'Tag nachtragen');
    await page.close();
  });
});
