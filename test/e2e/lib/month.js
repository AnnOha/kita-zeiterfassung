// Steps on the month screens ("Mein Monat", a person's month seen from the team).
import { addMonths, escapeRegExp, hm, monthTitle } from './app.js';

export const SUMMARY = { role: 'region', name: 'Stundenkonto und Urlaub' };

// The h1 of the month screen reads "Dezember 2026".
export const monthHeading = (month) => ({ role: 'heading', level: 1, name: new RegExp(`${escapeRegExp(monthTitle(month))}$`) });

export async function waitForMonth(page, month) {
  await page.waitFor(monthHeading(month), { timeout: 10_000 });
  await page.waitFor(SUMMARY, { timeout: 10_000 });
}

// Steps with the arrows next to the title from month `from` to month `to`.
export async function stepToMonth(page, from, to) {
  let current = from;
  while (current !== to) {
    const next = addMonths(current, current < to ? 1 : -1);
    await page.click({ role: 'link', name: monthTitle(next), within: { role: 'navigation', name: 'Monat wechseln' } });
    await page.waitFor(monthHeading(next));
    current = next;
  }
  await page.waitFor(SUMMARY, { timeout: 10_000 });
}

// "Stundenstand +1:20" in the summary.
export async function expectStand(page, minutes) {
  await page.waitForText(new RegExp(`Stundenstand\\s+${escapeRegExp(hm(minutes, { sign: true }))}(\\s|$)`), { within: SUMMARY });
}

// "Übertrag aus November +3:15" (the month name may be hidden on small screens).
export async function expectCarryIn(page, minutes) {
  await page.waitForText(new RegExp(`Übertrag(\\s+aus\\s+\\S+)?\\s+${escapeRegExp(hm(minutes, { sign: true }))}(\\s|$)`), { within: SUMMARY });
}

export async function expectRemainingVacation(page, year, days) {
  await page.waitForText(new RegExp(`Resturlaub ${year}\\s+${days}\\s+Tag`), { within: SUMMARY });
}

// Buttons inside the row of one day. Their exact wording may change; they are found by the
// part a person would look for (the times, "Wie geplant", "Zeit … eintragen").
export const entryButton = (date, start, end) => ({
  role: 'button', name: new RegExp(`${start}( bis |–)${end}`), within: dayRow(date),
});
export const addButton = (date) => ({
  role: 'button', name: /^(Zeit|Weitere Zeit|Andere Zeit)\b.*eintragen$/, within: dayRow(date),
});
export const quickButton = (date) => ({ role: 'button', name: /wie geplant/i, within: dayRow(date) });
export const absenceButton = (date, kind) => ({ role: 'button', name: new RegExp(kind), within: dayRow(date) });

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

// The list item of one day; it starts with the weekday and the day number ("Sa 5 …").
export function dayRow(date) {
  const day = Number(date.slice(8));
  const weekday = WEEKDAY_SHORT[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
  return { role: 'listitem', text: new RegExp(`^${weekday} ${day}( |$)`) };
}

export async function expectDayText(page, date, text) {
  await page.waitForText(text, { within: dayRow(date) });
}

export async function expectNoDayText(page, date, text) {
  await page.waitForNoText(text, { within: dayRow(date) });
}
