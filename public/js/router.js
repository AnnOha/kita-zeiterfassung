import { historyView } from './views/history.js';
import { monthView } from './views/month.js';
import { passwordView } from './views/password.js';
import { peopleView } from './views/people.js';
import { personView } from './views/person.js';
import { teamView } from './views/team.js';

const MONTH = '(?<month>20\\d\\d-(?:0[1-9]|1[0-2]))';
const USER = '(?<userId>\\d+)';

const EVERYONE = ['mitarbeiter', 'leitung', 'traeger'];
const TIME_KEEPERS = ['mitarbeiter', 'leitung'];
const OVERSIGHT = ['leitung', 'traeger'];

const route = (path, tab, roles, view) => ({
  pattern: new RegExp(`^#/${path}$`), tab, roles, view,
});

const ROUTES = [
  route(`monat(?:/${MONTH})?`, 'monat', TIME_KEEPERS, monthView),
  route(`monat/${MONTH}/verlauf`, 'monat', TIME_KEEPERS, historyView),
  route(`team(?:/${MONTH})?`, 'team', OVERSIGHT, teamView),
  route(`team/${USER}/${MONTH}`, 'team', OVERSIGHT, monthView),
  route(`team/${USER}/${MONTH}/verlauf`, 'team', OVERSIGHT, historyView),
  route('personen', 'personen', ['leitung'], peopleView),
  route('personen/neu', 'personen', ['leitung'], personView),
  route(`personen/${USER}`, 'personen', ['leitung'], personView),
  route('passwort', 'passwort', EVERYONE, passwordView),
];

// Null if the address does not exist or is not meant for this role.
export function matchRoute(hash, role) {
  for (const { pattern, tab, roles, view } of ROUTES) {
    const match = pattern.exec(hash);
    if (match && roles.includes(role)) {
      const { month, userId } = match.groups ?? {};
      return { tab, view, params: { month, userId: userId && Number(userId) } };
    }
  }
  return null;
}

export const startHash = (role) => (role === 'traeger' ? '#/team' : '#/monat');
