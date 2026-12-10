import { PUBLIC } from './auth/access.js';
import { readSessionToken, resumeSession } from './auth/sessions.js';
import { createThrottle } from './auth/throttle.js';
import { localDate } from './calc/dates.js';
import { HttpError } from './http/errors.js';
import { parseUrl, readBody } from './http/request.js';
import { sendError, sendResult } from './http/respond.js';
import { matchRoute } from './http/router.js';
import { serveStatic } from './http/static.js';
import { entryRoutes } from './routes/entries.js';
import { reportRoutes } from './routes/reports.js';
import { sessionRoutes } from './routes/session.js';
import { userRoutes } from './routes/users.js';
import { findUser } from './store/users.js';

const ROUTES = [...sessionRoutes, ...userRoutes, ...entryRoutes, ...reportRoutes];
const CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const SIGNED_OUT = {
  expired: 'Die Anmeldung ist abgelaufen. Bitte neu anmelden.',
  deactivated: 'Dieses Konto ist deaktiviert.',
  'password-changed': 'Das Passwort wurde geändert. Bitte neu anmelden.',
  unauthenticated: 'Bitte anmelden.',
};

const signedOut = (code) => new HttpError(401, SIGNED_OUT[code], undefined, { code });

function authenticate(db, req, now) {
  const token = readSessionToken(req.headers.cookie);
  const session = token ? resumeSession(db, token, now) : { ended: 'unauthenticated' };
  if (session.ended) throw signedOut(session.ended);
  const actor = findUser(db, session.userId);
  if (!actor?.active) throw signedOut('deactivated');
  return { actor, session };
}

// Returns the request listener for http.createServer(). now is replaceable for tests.
export function createApp({ db, state, distDir, now = () => new Date() }) {
  const throttle = createThrottle();

  async function handleApi(req, res, url) {
    const match = matchRoute(ROUTES, req.method, url.pathname);
    if (!match) throw new HttpError(404, 'Diese Adresse gibt es nicht.');
    // The body is read first: everything after this line runs without interruption,
    // so permissions cannot change between the check and the action.
    const body = CHANGING_METHODS.has(req.method) ? await readBody(req) : {};

    const time = now();
    const context = {
      db, state, throttle, body,
      params: match.params,
      query: url.searchParams,
      now: time,
      today: localDate(time),
    };
    if (match.route.allow !== PUBLIC) {
      Object.assign(context, authenticate(db, req, time));
      if (!match.route.allow(context.actor, match.params.id)) {
        throw new HttpError(403, 'Dafür fehlt die Berechtigung.');
      }
    }
    sendResult(res, match.route.handler(context));
  }

  return async (req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const url = parseUrl(req);
      if (url.pathname.startsWith('/api/')) {
        // Shared PC: working times must not stay in the browser cache.
        res.setHeader('Cache-Control', 'no-store');
        await handleApi(req, res, url);
      } else {
        await serveStatic(distDir, req.method, url.pathname, res);
      }
    } catch (error) {
      sendError(res, error);
    }
  };
}
