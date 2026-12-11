export const OFFLINE = 'Keine Verbindung zum Kita-PC. Ist das Handy im Kita-WLAN?';
const BROKEN = 'Im Server ist ein Fehler aufgetreten.';

// An answer of the server that is not ok. details: the rest of the error body
// ({ field, weekday, code }), see SPEC §7.
export class ApiError extends Error {
  constructor(message, status, { field = null, weekday = null, code = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.field = field;
    this.weekday = weekday;
    this.code = code;
  }
}

// A mistake found in the form before anything was sent. Shown like a server message.
export class InputError extends Error {
  constructor(message, field) {
    super(message);
    this.name = 'InputError';
    this.field = field;
  }
}

let session = new AbortController();
let lastAnswerAt = Date.now();
let onSignedOut = () => {};

// handler(code, message) runs when the server answers 401 to a request that expected a session.
export function setSignedOutHandler(handler) {
  onSignedOut = handler;
}

// Answers that are still on their way belong to the person who just left.
export function abortAll() {
  session.abort();
  session = new AbortController();
}

// The server ends a session after 30 minutes without requests; this mirrors its clock.
export const idleMs = () => Date.now() - lastAnswerAt;

export const isAbort = (error) => error?.name === 'AbortError';

// allowUnauthorized: a 401 is an expected answer (wrong password, not signed in yet).
async function request(method, path, body, { signal, allowUnauthorized = false } = {}) {
  const ownSignal = session.signal;
  const options = { method, signal: signal ? AbortSignal.any([ownSignal, signal]) : ownSignal };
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
    options.signal.throwIfAborted();
    throw new ApiError(response ? BROKEN : OFFLINE, response?.status ?? 0);
  }
  options.signal.throwIfAborted();

  if (response.ok) {
    lastAnswerAt = Date.now();
    return data;
  }
  const error = new ApiError(data?.error ?? BROKEN, response.status, data ?? {});
  if (response.status === 401 && !allowUnauthorized) onSignedOut(error.code, error.message);
  else if (response.status !== 401) lastAnswerAt = Date.now();
  throw error;
}

export const api = {
  get: (path, options) => request('GET', path, undefined, options),
  post: (path, body, options) => request('POST', path, body, options),
  put: (path, body, options) => request('PUT', path, body, options),
  patch: (path, body, options) => request('PATCH', path, body, options),
  del: (path, options) => request('DELETE', path, undefined, options),
};

export function errorMessage(error) {
  if (error instanceof ApiError || error instanceof InputError) return error.message;
  console.error(error);
  return 'Da ist etwas schiefgegangen. Bitte die Seite neu laden.';
}
