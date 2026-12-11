import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hrefFor, matchRoute, startRoute } from '../../web/src/app/routes.js';

const mitarbeiter = { id: 2, role: 'mitarbeiter' };
const leitung = { id: 1, role: 'leitung' };
const traeger = { id: 9, role: 'traeger' };

// address -> expected route name for Mitarbeiter/in, Leitung, Träger (null = not allowed).
const TABLE = [
  ['/monat', 'month', 'month', null],
  ['/monat/2026-12', 'month', 'month', null],
  ['/team', null, 'team', 'team'],
  ['/team/2026-12', null, 'team', 'team'],
  ['/team/5', null, 'person-month', 'person-month'],
  ['/team/5/2026-11', null, 'person-month', 'person-month'],
  ['/verlauf/2/2026-12', 'history', 'history', 'history'],
  ['/verlauf/1/2026-12', null, 'history', 'history'],
  ['/verlauf/9/2026-12', null, 'history', null],
  ['/personen', null, 'people', null],
  ['/personen/neu', null, 'new-person', null],
  ['/personen/5', null, 'person', null],
  ['/passwort', 'password', 'password', 'password'],
];

test('who may open which address', () => {
  for (const [path, ...expected] of TABLE) {
    const names = [mitarbeiter, leitung, traeger].map((user) => matchRoute(path, user)?.name ?? null);
    assert.deepEqual(names, expected, path);
  }
});

test('addresses that do not exist', () => {
  for (const path of ['', '/', '/monat/2026-13', '/monat/12-2026', '/monat/', '/team/0', '/team/abc',
    '/personen/05', '/personen/neu/1', '/verlauf/2', '/anmelden', '/unbekannt']) {
    assert.equal(matchRoute(path, leitung), null, path);
  }
});

test('parameters are read as numbers and months', () => {
  assert.deepEqual(matchRoute('/team/5/2026-11', leitung).params, { userId: 5, month: '2026-11' });
  assert.deepEqual(matchRoute('/monat', mitarbeiter).params, {});
  assert.deepEqual(matchRoute('/personen/neu', leitung).params, {});
});

test('start page and links', () => {
  assert.equal(startRoute(mitarbeiter).name, 'month');
  assert.equal(startRoute(leitung).name, 'month');
  assert.equal(startRoute(traeger).name, 'team');
  assert.equal(hrefFor('month'), '#/monat');
  assert.equal(hrefFor('person-month', { userId: 5, month: '2026-11' }), '#/team/5/2026-11');
  assert.equal(hrefFor('history', { userId: 2, month: '2026-12' }), '#/verlauf/2/2026-12');
  assert.equal(hrefFor('new-person'), '#/personen/neu');
  assert.throws(() => hrefFor('nowhere'));
});
