import { UserError } from './errors.js';

const OFFLINE = 'Keine Verbindung zum Kita-PC. Ist das Handy im Kita-WLAN?';
const BROKEN = 'Im Server ist ein Fehler aufgetreten.';

let session = new AbortController();
let handleExpiry = () => {};
let lastAnswerAt = Date.now();

export function onSessionExpired(handler) {
  handleExpiry = handler;
}

// Answers still on the way belong to the person who just left and must not show up anymore.
export function abortRequests() {
  session.abort();
  session = new AbortController();
}

// The server ends a session after a time without requests; this mirrors its clock.
export const idleMilliseconds = () => Date.now() - lastAnswerAt;

// allowUnauthorized: a 401 is an expected answer and does not mean that the session expired.
async function request(method, path, body, { allowUnauthorized = false } = {}) {
  const { signal } = session;
  const options = { method, signal };
  if (method !== 'GET') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body ?? {});
  }

  let response;
  let data = null;
  try {
    response = await fetch(`/api${path}`, options);
    if (response.status !== 204) data = await response.json();
  } catch {
    signal.throwIfAborted();
    throw new UserError(response ? BROKEN : OFFLINE, { status: response?.status });
  }
  signal.throwIfAborted();

  if (response.status !== 401) lastAnswerAt = Date.now();
  else if (!allowUnauthorized) {
    handleExpiry();
    signal.throwIfAborted();
  }
  if (!response.ok) throw new UserError(data?.error ?? BROKEN, { status: response.status });
  return data;
}

export const api = {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, body, options) => request('POST', path, body, options),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};

// For Leitung and Träger. Returns the person together with the list it was found in.
export async function fetchUser(id) {
  const { users } = await api.get('/users');
  const user = users.find((candidate) => candidate.id === id);
  if (!user) throw new UserError('Diese Person gibt es nicht.', { status: 404 });
  return { user, users };
}
