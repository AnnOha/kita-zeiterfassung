import { canView, leitung, leitungOrTraeger } from '../auth/access.js';
import { currentRule } from '../calc/schedule.js';
import { route } from '../http/router.js';
import {
  assertCurrentPassword, createAccount, requireUser, updateAccount,
} from '../services/accounts.js';
import { putRule, removeRule } from '../services/schedules.js';
import { listRules } from '../store/schedules.js';
import { listUsers } from '../store/users.js';
import { date, newUser, scheduleDays, userChanges } from '../validate.js';

function getSchedule({ db, params, today }) {
  const user = requireUser(db, params.id);
  const rules = listRules(db, user.id);
  const rule = currentRule(rules, today) ?? { validFrom: null, days: scheduleDays([]) };
  const upcoming = rules.find((candidate) => candidate.validFrom > today && candidate !== rule);
  return { body: { ...rule, upcoming: upcoming ?? null, rules } };
}

function putSchedule({ db, params, body, actor, today, now }) {
  const user = requireUser(db, params.id);
  const validFrom = date(body.validFrom, 'Gilt ab', 'validFrom');
  const rule = { validFrom, days: scheduleDays(body.days) };
  return { body: putRule(db, { actor, userId: user.id, rule, replace: body.replace, today, now }) };
}

function deleteSchedule({ db, params, actor, today, now }) {
  const user = requireUser(db, params.id);
  const validFrom = date(params.validFrom, 'Gilt ab', 'validFrom');
  removeRule(db, { actor, userId: user.id, validFrom, today, now });
  return {};
}

function update(context) {
  const { db, params, body, actor, session, today, now } = context;
  const user = requireUser(db, params.id);
  const changes = userChanges(body);
  if (changes.password && user.id === actor.id) assertCurrentPassword(context, body.currentPassword);
  const options = { actor, currentTokenHash: session.tokenHash, today, now };
  return { body: { user: updateAccount(db, user, changes, options) } };
}

export const userRoutes = [
  route('GET', '/api/users', leitungOrTraeger, ({ db }) => ({ body: { users: listUsers(db) } })),
  route('POST', '/api/users', leitung,
    ({ db, body, today }) => ({ body: { user: createAccount(db, newUser(body, today)) } })),
  route('PATCH', '/api/users/:id', leitung, update),
  route('GET', '/api/users/:id/schedule', canView, getSchedule),
  route('PUT', '/api/users/:id/schedule', leitung, putSchedule),
  route('DELETE', '/api/users/:id/schedule/:validFrom', leitung, deleteSchedule),
];
