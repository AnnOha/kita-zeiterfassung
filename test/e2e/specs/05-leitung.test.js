// Leitung: Person mit Mo–Do anlegen, künftige Wochenregel (bleibt nach Neuladen sichtbar),
// Konto deaktivieren, Sommerschließzeit für alle buchen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, expectNoConsoleProblems, journey, localToday, login, monthOf, weekdayOf,
} from '../lib/app.js';
import { waitForMonth } from '../lib/month.js';

const thisMonth = monthOf(localToday());
const nextMonthStart = `${addMonths(thisMonth, 1)}-01`;
const NAV = { role: 'navigation', name: 'Bereiche' };
const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

async function openPeople(page) {
  await page.click({ role: 'link', name: 'Personen', within: NAV });
  await page.waitFor({ role: 'heading', level: 1, name: 'Personen' });
}

async function openPerson(page, name) {
  await openPeople(page);
  await page.click({ role: 'link', name: new RegExp(`^${name}`) });
  await page.waitFor({ role: 'heading', level: 1, name });
}

journey('Leitung verwaltet Personen', (ctx) => {
  test('Person mit Arbeitszeiten Montag bis Donnerstag anlegen', async () => {
    const page = await ctx.signIn('leitung');
    await openPeople(page);
    await page.click({ role: 'link', name: /Person anlegen/ });
    await page.waitFor({ role: 'heading', level: 1, name: 'Neue Person' });

    await page.fill('Name', 'Paula Neumann');
    await page.fill('Benutzername', 'paula');
    await page.fill('Startpasswort', 'Paula-Start-2026');
    await page.check('Mitarbeiter/in');
    await page.fill('Beginn', `${thisMonth}-01`);
    await page.fill('Stundenstand bei Beginn', '1:30');
    for (const day of WEEKDAYS.slice(0, 4)) {
      await page.fill(`${day} von`, '07:30');
      await page.fill(`${day} bis`, '15:00');
    }
    for (const day of WEEKDAYS.slice(4)) {
      await page.fill(`${day} von`, '');
      await page.fill(`${day} bis`, '');
    }
    // 4 × (7:30 − 0:30 Pause) = 28:00, and the vacation suggestion follows the four days.
    await page.waitForText(/Wochensoll\s*28:00/);
    await page.waitForText(/24 Urlaubstage/);
    await page.fill('Urlaubstage pro Jahr', '24');
    await page.click({ role: 'button', name: 'Person anlegen' });

    await page.waitFor({ role: 'heading', level: 1, name: 'Personen' });
    const row = { role: 'link', name: /^Paula Neumann/ };
    await page.waitFor(row);
    await page.waitForText(/24 Tage Urlaub/, { within: row });

    // The new person can sign in and sees her month with the hours.
    const own = await ctx.newPage();
    await own.goto(ctx.stack.url);
    await login(own, 'paula', 'Paula-Start-2026');
    await waitForMonth(own, thisMonth);
    await own.waitForText('Paula Neumann');
    await own.waitForText(/07:30–15:00/);
    await own.close();
    await expectNoConsoleProblems(page, 'Person anlegen');
    await page.close();
  });

  test('künftige Wochenregel speichern: nach dem Neuladen noch sichtbar, Vormonate unverändert', async () => {
    const api = await ctx.stack.api('leitung');
    const { users } = await api.get('/users');
    const paula = users.find((user) => user.username === 'paula');
    assert.ok(paula, 'Paula aus dem ersten Test fehlt');
    const monthBefore = await api.get(`/users/${paula.id}/month/${thisMonth}`);

    const page = await ctx.signIn('leitung');
    await openPerson(page, 'Paula Neumann');
    // Field names on this screen are unique; no container is needed to find them.
    const schedule = { role: 'document' };
    await page.waitFor({ role: 'field', name: 'Montag von' });
    assert.equal(await page.value({ role: 'field', name: 'Montag von', within: schedule }), '07:30');
    assert.equal(await page.value({ role: 'field', name: 'Freitag von', within: schedule }), '');

    await page.fill({ name: 'Freitag von', within: schedule }, '08:00');
    await page.fill({ name: 'Freitag bis', within: schedule }, '12:00');
    await page.fill({ name: 'Gilt ab', within: schedule }, nextMonthStart);
    await page.click({ role: 'button', name: 'Arbeitszeiten speichern', within: schedule });
    await page.waitForText('Gespeichert', { within: { role: 'status' } });
    const [year, month] = nextMonthStart.split('-').map(Number);
    const monthName = new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' })
      .format(new Date(Date.UTC(year, month - 1, 1)));
    // "Ab Freitag, 1. Januar 2027: …" or "Gilt erst ab Freitag, 1. Januar 2027."
    const upcoming = new RegExp(`ab .*1\\. ${monthName} ${year}`, 'i');
    await page.waitForText(upcoming, { within: schedule });

    await page.reload();
    await page.waitFor({ role: 'heading', level: 1, name: 'Paula Neumann' }, { timeout: 10_000 });
    await page.waitForText(upcoming, { within: schedule });
    assert.equal(await page.value({ role: 'field', name: 'Freitag von', within: schedule }), '08:00');
    assert.equal(await page.value({ role: 'field', name: 'Freitag bis', within: schedule }), '12:00');

    // Server: the rule is planned, and this month keeps Friday free.
    const saved = await api.get(`/users/${paula.id}/schedule`);
    assert.equal(saved.upcoming?.validFrom, nextMonthStart);
    const monthAfter = await api.get(`/users/${paula.id}/month/${thisMonth}`);
    assert.deepEqual(monthAfter.days.map((day) => day.targetMin), monthBefore.days.map((day) => day.targetMin));
    await expectNoConsoleProblems(page, 'Wochenregel');
    await page.close();
  });

  test('Konto deaktivieren: Anmeldung geht nicht mehr, offene Sitzung endet', async () => {
    const mehmet = await ctx.signIn('mehmet');
    await waitForMonth(mehmet, thisMonth);

    const page = await ctx.signIn('leitung');
    await openPerson(page, 'Mehmet Kaya');
    await page.click({ role: 'button', name: /deaktivieren$/i });
    const confirm = { role: 'dialog', name: /deaktivieren\?/ };
    await page.waitFor(confirm);
    await page.click({ role: 'button', name: 'Deaktivieren', within: confirm });
    await page.waitForGone(confirm);
    await page.waitFor({ role: 'button', name: /Wieder aktivieren/ });

    await openPeople(page);
    await page.waitFor({ role: 'heading', name: 'Deaktiviert' });
    const inactive = { role: 'region', name: 'Deaktiviert' };
    await page.waitForText('Mehmet Kaya', { within: inactive });

    // The open session of Mehmet ends: on the next load he is asked to sign in.
    await mehmet.reload();
    await mehmet.waitFor({ role: 'button', name: 'Anmelden' });
    await mehmet.waitForNoText('Mehmet Kaya');
    await mehmet.fill('Benutzername', 'mehmet');
    await mehmet.fill('Passwort', 'Sonnenschein-Test');
    await mehmet.click({ role: 'button', name: 'Anmelden' });
    await mehmet.waitFor({ role: 'alert' });
    assert.equal(await mehmet.count({ role: 'button', name: 'Abmelden' }), 0);
    await mehmet.close();
    await expectNoConsoleProblems(page, 'Deaktivieren');
    await page.close();
  });

  test('Sommerschließzeit für alle aktiven Personen als Urlaub buchen', async () => {
    const year = Number(thisMonth.slice(0, 4)) + 1;
    let from = `${year}-07-20`;
    while (weekdayOf(from) !== 1) from = addDays(from, 1);
    const to = addDays(from, 11);

    const page = await ctx.signIn('leitung');
    await openPeople(page);
    await page.click({ role: 'button', name: 'Zeitraum eintragen' });
    const sheet = { role: 'dialog', name: /Sommerschließzeit/ };
    await page.waitFor(sheet);
    await page.fill({ name: 'Von', within: sheet }, from);
    await page.fill({ name: 'Bis', within: sheet }, to);
    // One or two steps, depending on the build: "Weiter" and a question, or straight away.
    await page.click({ role: 'button', name: /^(Weiter|Für alle eintragen)$/, within: sheet });
    const confirm = { role: 'dialog', name: /^Für alle/ };
    await page.waitForText(/Tage? Urlaub eingetragen|Für alle Urlaub eintragen?/, { timeout: 10_000 });
    if (await page.isVisible(confirm)) {
      await page.waitForText(/Person/, { within: confirm });
      await page.click({ role: 'button', name: /Für alle eintragen/, within: confirm });
    }
    await page.waitForText(/\d+ Tage? Urlaub eingetragen/, { timeout: 10_000 });

    const api = await ctx.stack.api('leitung');
    const { users } = await api.get('/users');
    const staff = users.filter((user) => user.active && user.role !== 'traeger');
    let total = 0;
    for (const user of staff) {
      // The period may reach into the next month.
      const months = [...new Set([from.slice(0, 7), to.slice(0, 7)])];
      const days = (await Promise.all(months.map((month) => api.get(`/users/${user.id}/month/${month}`)))).flatMap((data) => data.days);
      const booked = days.filter((day) => day.date >= from && day.date <= to && day.status === 'vacation');
      assert.ok(booked.length > 0, `${user.displayName}: kein Urlaub gebucht`);
      total += booked.length;
    }
    const inactive = users.find((user) => user.username === 'mehmet');
    const data = await api.get(`/users/${inactive.id}/month/${from.slice(0, 7)}`);
    assert.equal(data.days.filter((day) => day.status === 'vacation' && day.date >= from && day.date <= to).length, 0,
      'deaktivierte Person bekommt keinen Urlaub');
    await page.waitForText(`${total} Tage Urlaub eingetragen`);
    await expectNoConsoleProblems(page, 'Sommerschließzeit');
    await page.close();
  });
});
