// Mitarbeiter: Zeitblöcke hinzufügen, ändern, löschen; Pausenregel sichtbar; Änderungsverlauf
// zeigt vorher und nachher. Alles im Vormonat, damit die Tage sicher schon zählen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addMonths, expectNoConsoleProblems, hm, journey, localToday, monthOf, monthTitle,
} from '../lib/app.js';
import {
  addButton, entryButton, expectDayText, expectNoDayText, expectStand, stepToMonth, waitForMonth,
} from '../lib/month.js';

const thisMonth = monthOf(localToday());
const previousMonth = addMonths(thisMonth, -1);

async function freeDays(ctx) {
  const api = await ctx.stack.api('mehmet');
  const data = await api.get(`/users/${api.user.id}/month/${previousMonth}`);
  return { api, data, free: data.days.filter((day) => day.status === 'free' && day.entries.length === 0) };
}

async function openPreviousMonth(ctx) {
  const page = await ctx.signIn('mehmet');
  await waitForMonth(page, thisMonth);
  await stepToMonth(page, thisMonth, previousMonth);
  return page;
}

const DIALOG_NEW = { role: 'dialog', name: /^Zeit eintragen/ };
const DIALOG_EDIT = { role: 'dialog', name: /^Zeit ändern/ };

journey('Zeitblöcke und Pausenregel', (ctx) => {
  test('Pausenregel: 08:00–14:15 ergibt 5:45, 08:00–14:00 ergibt 6:00', async () => {
    const { data, free } = await freeDays(ctx);
    const day = free[0];
    assert.ok(day, `kein freier Tag im ${previousMonth}`);
    const page = await openPreviousMonth(ctx);
    await expectStand(page, data.carryOutMin);

    await page.click(addButton(day.date));
    await page.waitFor(DIALOG_NEW);
    await page.fill({ name: 'Von', within: DIALOG_NEW }, '08:00');
    await page.fill({ name: 'Bis', within: DIALOG_NEW }, '14:00');
    await page.fill({ name: /^Pause/, within: DIALOG_NEW }, '0');
    // The preview while typing already follows the rule.
    await page.waitForText(/6:00 Std\./, { within: DIALOG_NEW });
    await page.fill({ name: 'Bis', within: DIALOG_NEW }, '14:15');
    await page.waitForText(/5:45 Std\./, { within: DIALOG_NEW });
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_NEW });
    await page.waitForGone(DIALOG_NEW);

    await expectDayText(page, day.date, '08:00–14:15');
    await expectDayText(page, day.date, '5:45');
    await expectDayText(page, day.date, /Pause 0:30 automatisch|auto/);
    // A free day: all 5:45 go to the balance.
    await expectStand(page, data.carryOutMin + 345);
    await expectNoConsoleProblems(page, 'Pausenregel');
    await page.close();
  });

  test('Block hinzufügen, zweiten Block am Abend, ändern und löschen', async () => {
    const { data, free } = await freeDays(ctx);
    const day = free[1];
    assert.ok(day, `kein zweiter freier Tag im ${previousMonth}`);
    const page = await openPreviousMonth(ctx);
    const stand = data.carryOutMin;
    await expectStand(page, stand);

    // Add 09:00–13:00.
    await page.click(addButton(day.date));
    await page.waitFor(DIALOG_NEW);
    await page.fill({ name: 'Von', within: DIALOG_NEW }, '09:00');
    await page.fill({ name: 'Bis', within: DIALOG_NEW }, '13:00');
    await page.fill({ name: /^Notiz/, within: DIALOG_NEW }, 'Sommerfest aufbauen');
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_NEW });
    await page.waitForGone(DIALOG_NEW);
    await expectDayText(page, day.date, '09:00–13:00');
    await expectDayText(page, day.date, 'Sommerfest aufbauen');
    await expectStand(page, stand + 240);

    // A second block in the evening (Dienstbesprechung): both count, the gap is no break.
    await page.click(addButton(day.date));
    await page.waitFor(DIALOG_NEW);
    await page.fill({ name: 'Von', within: DIALOG_NEW }, '18:00');
    await page.fill({ name: 'Bis', within: DIALOG_NEW }, '19:30');
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_NEW });
    await page.waitForGone(DIALOG_NEW);
    await expectDayText(page, day.date, '18:00–19:30');
    await expectDayText(page, day.date, '5:30');
    await expectStand(page, stand + 330);

    // Overlapping blocks are refused with a message in the dialog.
    await page.click(addButton(day.date));
    await page.waitFor(DIALOG_NEW);
    await page.fill({ name: 'Von', within: DIALOG_NEW }, '12:00');
    await page.fill({ name: 'Bis', within: DIALOG_NEW }, '14:00');
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_NEW });
    await page.waitFor({ role: 'alert', within: DIALOG_NEW });
    await page.click({ role: 'button', name: 'Abbrechen', within: DIALOG_NEW });
    await page.waitForGone(DIALOG_NEW);
    await expectStand(page, stand + 330);

    // Edit the first block: 09:00–13:00 -> 08:00–13:00.
    await page.click(entryButton(day.date, '09:00', '13:00'));
    await page.waitFor(DIALOG_EDIT);
    assert.equal(await page.value({ role: 'field', name: 'Von', within: DIALOG_EDIT }), '09:00');
    await page.fill({ name: 'Von', within: DIALOG_EDIT }, '08:00');
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_EDIT });
    await page.waitForGone(DIALOG_EDIT);
    await expectDayText(page, day.date, '08:00–13:00');
    await expectNoDayText(page, day.date, '09:00–13:00');
    await expectStand(page, stand + 390);

    // Delete the evening block, with a question first.
    await page.click(entryButton(day.date, '18:00', '19:30'));
    await page.waitFor(DIALOG_EDIT);
    await page.click({ role: 'button', name: /löschen/i, within: DIALOG_EDIT });
    const confirm = { role: 'dialog', name: /löschen\?/i };
    await page.waitFor(confirm);
    await page.click({ role: 'button', name: 'Löschen', within: confirm });
    await page.waitForGone(confirm);
    await expectNoDayText(page, day.date, '18:00–19:30');
    await expectDayText(page, day.date, '08:00–13:00');
    await expectStand(page, stand + 300);

    // Delete the last block: the day is free again.
    await page.click(entryButton(day.date, '08:00', '13:00'));
    await page.waitFor(DIALOG_EDIT);
    await page.click({ role: 'button', name: /löschen/i, within: DIALOG_EDIT });
    await page.waitFor(confirm);
    await page.click({ role: 'button', name: 'Löschen', within: confirm });
    await page.waitForGone(confirm);
    await expectNoDayText(page, day.date, '08:00–13:00');
    await expectDayText(page, day.date, 'frei');
    await expectStand(page, stand);
    await expectNoConsoleProblems(page, 'Blöcke');
    await page.close();
  });

  test('Änderungsverlauf zeigt vorher und nachher', async () => {
    const api = await ctx.stack.api('mehmet');
    const data = await api.get(`/users/${api.user.id}/month/${previousMonth}`);
    const day = data.days.find((candidate) => candidate.status === 'worked' && candidate.targetMin > 0
      && candidate.entries.length === 1 && candidate.entries[0].type === 'work' && !candidate.entries[0].note);
    assert.ok(day, 'kein Tag mit genau einem Block im Vormonat');
    const [entry] = day.entries;
    const newEnd = entry.end === '17:05' ? '17:10' : '17:05';

    const page = await openPreviousMonth(ctx);
    await page.click(entryButton(day.date, entry.start, entry.end));
    await page.waitFor(DIALOG_EDIT);
    await page.fill({ name: 'Bis', within: DIALOG_EDIT }, newEnd);
    await page.fill({ name: /^Notiz/, within: DIALOG_EDIT }, 'Elterngespräch');
    await page.click({ role: 'button', name: 'Speichern', within: DIALOG_EDIT });
    await page.waitForGone(DIALOG_EDIT);
    await expectDayText(page, day.date, `${entry.start}–${newEnd}`);

    await page.click({ role: 'link', name: 'Änderungsverlauf' });
    await page.waitFor({ role: 'heading', level: 1, name: /^Änderungen/ });
    await page.waitForText(monthTitle(previousMonth));
    const [, m, d] = day.date.split('-').map(Number);
    const change = { role: 'listitem', text: new RegExp(`0?${d}\\.0?${m}\\..*geändert`) };
    await page.waitFor(change);
    await page.waitForText(`${entry.start}–${entry.end}`, { within: change });
    await page.waitForText(`${entry.start}–${newEnd}`, { within: change });
    await page.waitForText('Elterngespräch', { within: change });
    await page.waitForText('Mehmet Kaya', { within: change });
    // "Vorher" and "Nachher" are there for screen readers even if they are not shown.
    const spoken = await page.evaluate(() => [...document.querySelectorAll('li')]
      .map((item) => item.textContent).find((text) => /geändert/.test(text)) ?? '');
    assert.match(spoken, /Vorher/);
    assert.match(spoken, /Nachher/);

    // Seeded history (created and deleted entries) is listed too.
    await page.waitForText(/neu eingetragen/);
    await expectNoConsoleProblems(page, 'Verlauf');
    await page.close();
  });
});
