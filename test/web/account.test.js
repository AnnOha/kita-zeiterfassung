import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InputError } from '../../web/src/lib/api.js';
import { draftFrom, toAccountBody } from '../../web/src/screens/people/account.js';
import { EMPTY_WEEK } from '../../web/src/screens/people/hours.js';

const draft = (fields) => ({ ...draftFrom(null), displayName: 'Anna Lindner', username: 'anna', ...fields });

test('a new Träger gets an empty time account', () => {
  const body = toAccountBody(draft({ role: 'traeger', password: 'langes passwort' }), { isNew: true });
  assert.deepEqual(body, {
    displayName: 'Anna Lindner',
    username: 'anna',
    role: 'traeger',
    password: 'langes passwort',
    vacationDays: 0,
    openingBalanceMin: 0,
    days: EMPTY_WEEK,
  });
});

test('an existing Träger sends only name, login and role', () => {
  const body = toAccountBody(draft({ role: 'traeger', openingBalance: 'kaputt' }), { isNew: false });
  assert.deepEqual(body, { displayName: 'Anna Lindner', username: 'anna', role: 'traeger' });
});

test('hours balance as typed', () => {
  const body = toAccountBody(draft({ openingBalance: '-2:30', vacationDays: '24', startDate: '2026-08-01' }), { isNew: true });
  assert.equal(body.openingBalanceMin, -150);
  assert.equal(body.vacationDays, 24);
  assert.equal(body.startDate, '2026-08-01');
  assert.equal('password' in body, false);
});

test('an invalid hours balance is a local error on its field', () => {
  assert.throws(
    () => toAccountBody(draft({ openingBalance: '3,5' }), { isNew: false }),
    (error) => error instanceof InputError && error.field === 'openingBalanceMin',
  );
});

test('the own new password goes with the current one', () => {
  const values = draft({ password: 'neues passwort', currentPassword: 'altes passwort' });
  assert.equal(toAccountBody(values, { isNew: false, own: true }).currentPassword, 'altes passwort');
  assert.equal('currentPassword' in toAccountBody(values, { isNew: false }), false);
  assert.equal('currentPassword' in toAccountBody(draft({}), { isNew: false, own: true }), false);
});
