import { useSyncExternalStore } from 'react';
import { useSession } from './session.jsx';

// Addresses live in the part after '#', so the server only ever serves one page.
// ':name?' is an optional last segment; a missing month means the current one.
const PARAM_PATTERNS = {
  month: '\\d{4}-(?:0[1-9]|1[0-2])',
  userId: '[1-9]\\d*',
};

const keepsTime = (user) => user.role !== 'traeger';
const overseesTeam = (user) => user.role !== 'mitarbeiter';
const isLeitung = (user) => user.role === 'leitung';

const ROUTES = [
  { name: 'month', path: '/monat/:month?', allow: keepsTime },
  { name: 'person-month', path: '/team/:userId/:month?', allow: overseesTeam },
  {
    name: 'history',
    path: '/verlauf/:userId/:month',
    allow: (user, { userId }) => (userId === user.id ? keepsTime(user) : overseesTeam(user)),
  },
  { name: 'team', path: '/team/:month?', allow: overseesTeam },
  { name: 'people', path: '/personen', allow: isLeitung },
  { name: 'person', path: '/personen/:userId', allow: isLeitung, patterns: { userId: '[1-9]\\d*|neu' } },
  { name: 'password', path: '/passwort', allow: () => true },
  { name: 'login', path: '/anmelden', allow: () => false },
].map((route) => ({ ...route, regex: compile(route) }));

function compile({ path, patterns = {} }) {
  const source = path.replace(/\/:(\w+)(\?)?/g, (_, name, optional) => {
    const group = `/(?<${name}>${patterns[name] ?? PARAM_PATTERNS[name]})`;
    return optional ? `(?:${group})?` : group;
  });
  return new RegExp(`^${source}$`);
}

const toParam = (value) => (/^\d+$/.test(value) ? Number(value) : value);

// The route for an address, or null if it does not exist or is not meant for this person.
export function matchRoute(path, user) {
  for (const route of ROUTES) {
    const match = route.regex.exec(path);
    if (!match) continue;
    const params = {};
    for (const [key, value] of Object.entries(match.groups ?? {})) {
      if (value !== undefined) params[key] = toParam(value);
    }
    return route.allow(user, params) ? { name: route.name, params } : null;
  }
  return null;
}

export const startRoute = (user) => ({ name: user.role === 'traeger' ? 'team' : 'month', params: {} });

export function hrefFor(name, params = {}) {
  const route = ROUTES.find((candidate) => candidate.name === name);
  if (!route) throw new Error(`Unknown route: ${name}`);
  const path = route.path.replace(/\/:(\w+)(\?)?/g, (_, key) => (
    params[key] === undefined ? '' : `/${params[key]}`
  ));
  return `#${path}`;
}

export function navigate(name, params, { replace = false } = {}) {
  const href = hrefFor(name, params);
  if (replace) location.replace(href);
  else location.hash = href;
}

const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const currentPath = () => location.hash.slice(1);

export const useHashPath = () => useSyncExternalStore(subscribe, currentPath);

// { name, params } of the current address. An address that does not exist or that this person
// may not see counts as the start route; App also corrects the address itself.
export function useRoute() {
  const path = useHashPath();
  const { user } = useSession();
  if (!user) return { name: 'login', params: {} };
  return matchRoute(path, user) ?? startRoute(user);
}

export function Link({ to, params, ...props }) {
  return <a href={hrefFor(to, params)} {...props} />;
}
