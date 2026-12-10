// Parameters ending in "id" only match digits and are passed on as numbers.
const isId = (name) => /id$/i.test(name);

export function route(method, path, allow, handler) {
  const source = path.replace(/:(\w+)/g,
    (_, name) => `(?<${name}>${isId(name) ? '\\d{1,15}' : '[^/]+'})`);
  return { method, pattern: new RegExp(`^${source}$`), allow, handler };
}

export function matchRoute(routes, method, pathname) {
  for (const candidate of routes) {
    const match = candidate.method === method && candidate.pattern.exec(pathname);
    if (match) {
      const params = Object.fromEntries(Object.entries(match.groups ?? {})
        .map(([name, value]) => [name, isId(name) ? Number(value) : value]));
      return { route: candidate, params };
    }
  }
  return null;
}
