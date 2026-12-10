import { canView, leitung, leitungOrTraeger } from '../auth/access.js';
import { currentRule } from '../calc/schedule.js';
import { transaction } from '../db.js';
import { route } from '../http/router.js';
import { createAccount, requireUser, updateAccount } from '../services/accounts.js';
import { listRules, saveRule } from '../store/schedules.js';
import { listUsers } from '../store/users.js';
import { date, newUser, scheduleDays, userChanges } from '../validate.js';

function getSchedule({ db, params, today }) {
  const user = requireUser(db, params.id);
  const rule = currentRule(listRules(db, user.id), today);
  return { body: rule ?? { validFrom: null, days: scheduleDays([]) } };
}

function putSchedule({ db, params, body }) {
  const user = requireUser(db, params.id);
  const rule = { validFrom: date(body.validFrom, 'Gültig ab'), days: scheduleDays(body.days) };
  transaction(db, () => saveRule(db, user.id, rule));
  return { body: rule };
}

function update({ db, params, body, session, today }) {
  const user = requireUser(db, params.id);
  const context = { currentTokenHash: session.tokenHash, today };
  return { body: { user: updateAccount(db, user, userChanges(body), context) } };
}

export const userRoutes = [
  route('GET', '/api/users', leitungOrTraeger, ({ db }) => ({ body: { users: listUsers(db) } })),
  route('POST', '/api/users', leitung,
    ({ db, body, today }) => ({ body: { user: createAccount(db, newUser(body, today)) } })),
  route('PATCH', '/api/users/:id', leitung, update),
  route('GET', '/api/users/:id/schedule', canView, getSchedule),
  route('PUT', '/api/users/:id/schedule', leitung, putSchedule),
];
