// Shared steps and expectations for the user journeys.
import assert from 'node:assert/strict';
import { after, before, describe } from 'node:test';
import { launchBrowser } from './browser.js';
import { DEMO_PASSWORD, startStack } from './stack.js';

export { DEMO_PASSWORD };

// The specs live under test/, so plain `npm test` (node --test) finds them too. They only run
// when started through `npm run test:e2e`, which builds the app first.
export const E2E_ENABLED = process.env.KITA_E2E === '1';

export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1280, height: 900 };

// describe() with its own server, fresh database and browser. fn receives a context:
//   ctx.stack   server, database, API client     ctx.browser   Edge
//   ctx.signIn(username, { viewport, password }) -> signed-in page
export function journey(name, fn) {
  describe(name, { skip: E2E_ENABLED ? false : 'nur mit „npm run test:e2e“', timeout: 180_000 }, () => {
    const ctx = {};
    before(async () => {
      ctx.stack = await startStack();
      ctx.browser = await launchBrowser();
      ctx.newPage = (viewport = DESKTOP) => ctx.browser.newPage(viewport);
      ctx.signIn = async (username, { viewport = DESKTOP, password = DEMO_PASSWORD } = {}) => {
        const page = await ctx.newPage(viewport);
        await page.goto(ctx.stack.url);
        await login(page, username, password);
        return page;
      };
    });
    after(async () => {
      await ctx.browser?.close();
      await ctx.stack?.stop();
    });
    fn(ctx);
  });
}

export async function login(page, username, password = DEMO_PASSWORD) {
  await page.fill('Benutzername', username);
  await page.fill('Passwort', password);
  await page.click({ role: 'button', name: 'Anmelden' });
  // Signed in: the navigation of the app is there (on phones without the log-out button).
  await page.waitFor({ role: 'navigation', name: 'Bereiche' }, { timeout: 10_000 });
}

// The log-out button sits in the navigation (desktop) or on the account screen (phone).
export async function logout(page) {
  if (await page.isVisible({ role: 'button', name: 'Abmelden' })) {
    await page.click({ role: 'button', name: 'Abmelden' });
  } else {
    await page.click({ role: 'link', name: /^Konto/ });
    await page.click({ role: 'button', name: 'Abmelden' });
  }
  await page.waitFor({ role: 'button', name: 'Anmelden' });
}

// The missing /favicon.ico is reported once by its own test (07-quality), not on every screen.
export const isFaviconProblem = (problem) => /\/favicon\.ico\b/.test(problem.text);

// allow: RegExp for lines a test provokes on purpose (e.g. the 401 of an expired session).
export async function expectNoConsoleProblems(page, where = '', { allow } = {}) {
  const problems = page.takeConsoleProblems().filter((problem) => !isFaviconProblem(problem)
    && !(allow && allow.test(problem.text)));
  assert.deepEqual(
    problems.map((problem) => `${problem.kind}: ${problem.text}`),
    [],
    `Konsolenfehler${where ? ` (${where})` : ''}`,
  );
}

export async function expectNoHorizontalScroll(page, where = '') {
  const overflow = await page.horizontalOverflow();
  if (overflow > 0) {
    const culprits = await page.overflowingElements();
    assert.fail(`Waagerechtes Scrollen um ${overflow}px${where ? ` auf ${where}` : ''} `
      + `bei ${page.viewport.width}px Breite. Ragt heraus: ${culprits.join('; ')}`);
  }
}

// ---- Dates and numbers, written the way the app shows them --------------------------------

const pad = (n) => String(n).padStart(2, '0');

export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const utc = (date) => {
  const [y, m, d = 1] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (instant) => `${instant.getUTCFullYear()}-${pad(instant.getUTCMonth() + 1)}-${pad(instant.getUTCDate())}`;

export function addDays(date, n) {
  const instant = utc(date);
  instant.setUTCDate(instant.getUTCDate() + n);
  return iso(instant);
}

export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number);
  const total = y * 12 + m - 1 + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

export const monthOf = (date) => date.slice(0, 7);
// 1 = Monday ... 7 = Sunday
export const weekdayOf = (date) => ((utc(date).getUTCDay() + 6) % 7) + 1;

export const monthName = (month) => new Intl.DateTimeFormat('de-DE', { month: 'long', timeZone: 'UTC' }).format(utc(month));
export const monthTitle = (month) => `${monthName(month)} ${month.slice(0, 4)}`;

const WEEKDAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

// 'Sa 05.12.' or 'Sa 5.12.': both spellings are accepted, the app pads the day today.
export function shortDatePattern(date) {
  const [, m, d] = date.split('-').map(Number);
  return `${WEEKDAY_SHORT[weekdayOf(date) - 1]} 0?${d}\\.0?${m}\\.`;
}

export const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 450 -> '7:30'; with sign '+7:30', '−0:15' (true minus), '0:00'.
export function hm(min, { sign = false } = {}) {
  const total = Math.abs(min);
  const text = `${Math.floor(total / 60)}:${pad(total % 60)}`;
  if (min < 0) return `−${text}`;
  return sign && min > 0 ? `+${text}` : text;
}
