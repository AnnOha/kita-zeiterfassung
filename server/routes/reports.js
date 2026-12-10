import { canView, leitungOrTraeger } from '../auth/access.js';
import { route } from '../http/router.js';
import { requireUser } from '../services/accounts.js';
import { monthReport, overviewRows } from '../services/reports.js';
import { listChanges } from '../store/audit.js';
import { month } from '../validate.js';

function getMonth({ db, params, today, state }) {
  const user = requireUser(db, params.id);
  return { body: monthReport(db, user, month(params.month), { today, state }) };
}

function getHistory({ db, params, query }) {
  const user = requireUser(db, params.id);
  return { body: { changes: listChanges(db, user.id, month(query.get('month'))) } };
}

function getOverview({ db, query, today, state }) {
  return { body: { rows: overviewRows(db, month(query.get('month')), { today, state }) } };
}

export const reportRoutes = [
  route('GET', '/api/users/:id/month/:month', canView, getMonth),
  route('GET', '/api/users/:id/history', canView, getHistory),
  route('GET', '/api/overview', leitungOrTraeger, getOverview),
];
