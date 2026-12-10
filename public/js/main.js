// Entry point: who is signed in, and which view is on the screen.
import { abortRequests, api, idleMilliseconds, onSessionExpired } from './api.js';
import { errorMessage, isAbort } from './errors.js';
import { matchRoute, startHash } from './router.js';
import * as screen from './screen.js';
import { closeDialogs } from './ui/dialog.js';
import { headerContent } from './ui/header.js';
import { clearStatus } from './ui/status.js';
import { loginPage } from './views/login.js';

const SESSION_LIMIT_MS = 30 * 60 * 1000;
const EXPIRED = 'Aus Sicherheitsgründen abgemeldet, weil 30 Minuten nichts passiert ist.';

let user = null;
// Whoever was thrown out by the timeout gets back to the same place after signing in again.
let expiredUserId = null;
// Counts renderings, so that a slow answer for an earlier view is thrown away.
let latestRender = 0;

// What views may ask of the app.
const app = {
  // Reloads the current view in place after a change.
  refresh: (focus) => render({ refresh: true, focus }),
  userChanged(updated) {
    const roleChanged = updated.role !== user.role;
    user = updated;
    screen.showHeader(headerContent(user, signOut));
    if (roleChanged) render();
    else screen.markTab(matchRoute(location.hash, user.role)?.tab);
  },
  endSession,
};

async function render({ refresh = false, focus } = {}) {
  if (!user) return;
  const route = matchRoute(location.hash, user.role);
  if (!route) {
    location.replace(startHash(user.role));
    return;
  }

  const run = ++latestRender;
  const remembered = refresh ? null : screen.rememberFocus();
  screen.markTab(route.tab);
  if (!refresh) {
    screen.showLoading();
    window.scrollTo(0, 0);
  }

  try {
    const page = await route.view({ ...route.params, user, app });
    if (run !== latestRender) return;
    const { scrollY } = window;
    screen.showPage(page);
    if (refresh) {
      window.scrollTo(0, scrollY);
      if (focus) screen.focusInside(focus);
    } else if (remembered) {
      screen.restoreFocus(remembered);
    }
  } catch (error) {
    if (run !== latestRender || isAbort(error)) return;
    screen.showFailure(errorMessage(error), () => render());
  }
}

function startSession(signedIn) {
  const someoneElse = expiredUserId !== null && expiredUserId !== signedIn.id;
  user = signedIn;
  expiredUserId = null;
  if (someoneElse) history.replaceState(null, '', startHash(user.role));
  screen.showHeader(headerContent(user, signOut));
  render();
}

function showLogin(notice) {
  screen.hideHeader();
  screen.showPage(loginPage({ notice, onSignedIn: startSession }));
  document.getElementById('username').focus();
}

// Removes everything that belongs to the person who was signed in (shared PC).
function endSession(notice) {
  user = null;
  latestRender += 1;
  abortRequests();
  closeDialogs();
  clearStatus();
  showLogin(notice);
}

function expire() {
  if (!user) return;
  expiredUserId = user.id;
  endSession(EXPIRED);
}

async function signOut() {
  try {
    await api.post('/logout', {}, { allowUnauthorized: true });
  } catch (error) {
    // 401: the session was already gone. Anything else means we are still signed in.
    if (error.status !== 401) throw error;
  }
  history.replaceState(null, '', location.pathname);
  endSession();
}

async function boot() {
  screen.showLoading();
  try {
    const { user: signedIn } = await api.get('/me', { allowUnauthorized: true });
    startSession(signedIn);
  } catch (error) {
    if (error.status === 401) showLogin();
    else screen.showFailure(errorMessage(error), boot);
  }
}

onSessionExpired(expire);
// Without this, the times would stay on the screen until someone clicks again.
setInterval(() => {
  if (idleMilliseconds() > SESSION_LIMIT_MS) expire();
}, 10_000);
window.addEventListener('hashchange', () => {
  closeDialogs();
  render();
});
boot();
