import { keepsTime } from '../lib/roles.js';

// Addresses live in the part after '#', so the server only ever serves one page.
// ':name' is a parameter, ':name?' an optional last one; a missing month means the current one.
const PARAMS = {
  month: (text) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(text) ? text : null),
  userId: (text) => (/^[1-9]\d*$/.test(text) ? Number(text) : null),
};

const recordsTime = (user) => keepsTime(user.role);
const overseesTeam = (user) => user.role !== 'mitarbeiter';
const isLeitung = (user) => user.role === 'leitung';

// Who may open what. The own history belongs to the own month, everyone else's to the team.
const ROUTES = [
  { name: 'month', path: '/monat/:month?', allow: recordsTime },
  { name: 'person-month', path: '/team/:userId/:month?', allow: overseesTeam },
  {
    name: 'history',
    path: '/verlauf/:userId/:month',
    allow: (user, { userId }) => (userId === user.id ? recordsTime(user) : overseesTeam(user)),
  },
  { name: 'team', path: '/team/:month?', allow: overseesTeam },
  { name: 'people', path: '/personen', allow: isLeitung },
  { name: 'new-person', path: '/personen/neu', allow: isLeitung },
  { name: 'person', path: '/personen/:userId', allow: isLeitung },
  { name: 'password', path: '/passwort', allow: () => true },
];

// The parameters if path fits pattern, otherwise null.
function matchPath(pattern, path) {
  const wanted = pattern.split('/');
  const given = path.split('/');
  if (given.length > wanted.length) return null;
  const params = {};
  for (const [index, part] of wanted.entries()) {
    const value = given[index];
    if (!part.startsWith(':')) {
      if (value !== part) return null;
    } else if (value === undefined) {
      if (!part.endsWith('?')) return null;
    } else {
      const name = part.slice(1).replace('?', '');
      const parsed = PARAMS[name](value);
      if (parsed === null) return null;
      params[name] = parsed;
    }
  }
  return params;
}

// The route for an address, or null if it does not exist or is not meant for this person.
export function matchRoute(path, user) {
  for (const route of ROUTES) {
    const params = matchPath(route.path, path);
    if (params) return route.allow(user, params) ? { name: route.name, params } : null;
  }
  return null;
}

export const startRoute = (user) => ({ name: keepsTime(user.role) ? 'month' : 'team', params: {} });

export function hrefFor(name, params = {}) {
  const route = ROUTES.find((candidate) => candidate.name === name);
  if (!route) throw new Error(`Unknown route: ${name}`);
  const path = route.path.split('/')
    .map((part) => (part.startsWith(':') ? params[part.slice(1).replace('?', '')] : part))
    .filter((part) => part !== undefined)
    .join('/');
  return `#${path}`;
}
