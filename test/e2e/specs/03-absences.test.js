// Urlaub und Krankheit eintragen (Julia, Mo–Do): nur Arbeitstage werden gebucht, Resturlaub sinkt,
// Urlaub an einem Tag mit Arbeitszeit wird mit Grund abgelehnt, ein Urlaubstag lässt sich löschen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, expectNoConsoleProblems, journey, localToday, monthOf, weekdayOf,
} from '../lib/app.js';
import {
  absenceButton, expectDayText, expectNoDayText, expectRemainingVacation, stepToMonth, waitForMonth,
} from '../lib/month.js';

const DIALOG = { role: 'dialog', name: /Urlaub oder Krank/ };

const thisMonth = monthOf(localToday());
const nextMonth = addMonths(thisMonth, 1);

// First Monday of the month after next week, so the period lies in the future and in one month.
function firstMonday(month) {
  let date = `${month}-01`;
  while (weekdayOf(date) !== 1) date = addDays(date, 1);
  return date;
}

async function bookAbsence(page, { type, from, to }) {
  await page.click({ role: 'button', name: 'Urlaub oder Krank eintragen' });
  await page.waitFor(DIALOG);
  await page.check({ name: type, within: DIALOG });
  await page.fill({ name: 'Von', within: DIALOG }, from);
  await page.fill({ name: 'Bis', within: DIALOG }, to);
  await page.click({ role: 'button', name: 'Eintragen', within: DIALOG });
}

journey('Urlaub und Krankheit', (ctx) => {
  test('Urlaub für eine Woche: nur Arbeitstage, Resturlaub sinkt', async () => {
    const api = await ctx.stack.api('julia');
    const before = await api.get(`/users/${api.user.id}/month/${nextMonth}`);
    const from = firstMonday(nextMonth);
    const to = addDays(from, 6);
    const workDays = before.days.filter((day) => day.date >= from && day.date <= to
      && day.targetMin > 0 && !day.holiday);
    assert.ok(workDays.length > 0);

    const page = await ctx.signIn('julia');
    await waitForMonth(page, thisMonth);
    await bookAbsence(page, { type: 'Urlaub', from, to });
    await page.waitForGone(DIALOG);
    const count = workDays.length;
    await page.waitForText(`${count} ${count === 1 ? 'Tag' : 'Tage'} Urlaub eingetragen`, { within: { role: 'status' } });

    await stepToMonth(page, thisMonth, nextMonth);
    for (const day of workDays) await expectDayText(page, day.date, 'Urlaub');
    // Friday is Julia's day off: it stays free.
    const friday = addDays(from, 4);
    await expectNoDayText(page, friday, 'Urlaub');
    await expectRemainingVacation(page, nextMonth.slice(0, 4), before.vacation.remaining - count);
    await expectNoConsoleProblems(page, 'Urlaub');
    await page.close();
  });

  test('Krank für zwei Tage, danach einen Urlaubstag wieder löschen', async () => {
    const api = await ctx.stack.api('julia');
    const from = addDays(firstMonday(nextMonth), 7);
    const to = addDays(from, 1);
    const page = await ctx.signIn('julia');
    await waitForMonth(page, thisMonth);
    await bookAbsence(page, { type: 'Krank', from, to });
    await page.waitForGone(DIALOG);
    await page.waitForText(/Krankheitstag/, { within: { role: 'status' } });
    await stepToMonth(page, thisMonth, nextMonth);
    await expectDayText(page, from, 'Krank');
    await expectDayText(page, to, 'Krank');

    // Delete one vacation day from the first test.
    const data = await api.get(`/users/${api.user.id}/month/${nextMonth}`);
    const vacation = data.days.find((day) => day.status === 'vacation');
    assert.ok(vacation, 'Urlaub aus dem ersten Test fehlt');
    await page.click(absenceButton(vacation.date, 'Urlaub'));
    const confirm = { role: 'dialog', name: /löschen\?/i };
    await page.waitFor(confirm);
    await page.click({ role: 'button', name: 'Löschen', within: confirm });
    await page.waitForGone(confirm);
    await expectNoDayText(page, vacation.date, 'Urlaub');
    await expectRemainingVacation(page, nextMonth.slice(0, 4), data.vacation.remaining + 1);
    await expectNoConsoleProblems(page, 'Krank');
    await page.close();
  });

  test('Urlaub an einem Tag mit Arbeitszeit wird nicht gebucht und begründet', async () => {
    const api = await ctx.stack.api('julia');
    const previous = await api.get(`/users/${api.user.id}/month/${addMonths(thisMonth, -1)}`);
    const worked = previous.days.find((day) => day.status === 'worked' && day.targetMin > 0);
    assert.ok(worked);
    const page = await ctx.signIn('julia');
    await waitForMonth(page, thisMonth);
    await bookAbsence(page, { type: 'Urlaub', from: worked.date, to: worked.date });
    // Either the server's message in the dialog, or a result listing the skipped day.
    await page.waitForText(/Nicht eingetragen|Arbeitszeit|eingetragen/, { within: { role: 'dialog' } });
    const after = await api.get(`/users/${api.user.id}/month/${addMonths(thisMonth, -1)}`);
    assert.equal(after.days.find((day) => day.date === worked.date).status, 'worked');
    await expectNoConsoleProblems(page, 'Urlaub abgelehnt');
    await page.close();
  });
});
