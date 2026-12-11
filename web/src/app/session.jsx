import {
  createContext, useCallback, useContext, useEffect, useEffectEvent, useMemo, useRef, useState,
} from 'react';
import {
  abortAll, api, idleMs, setSignedOutHandler,
} from '../lib/api.js';

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const IDLE_NOTICE = 'Aus Sicherheitsgründen abgemeldet, weil 30 Minuten nichts passiert ist.';

// The text on the sign-in page after the server ended a session (SPEC §7: 401 with code).
// Only the timeout gets the explanation of the shared PC; otherwise the server's own words.
const signedOutNotice = (code, message) => {
  if (code === 'expired') return IDLE_NOTICE;
  if (code === 'unauthenticated') return null;
  return message;
};

const clearAddress = () => history.replaceState(null, '', location.pathname);

const SessionContext = createContext(null);

// state.status: 'checking' (asking the server), 'failed' (server not reachable), 'ready'.
export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'checking', user: null, notice: null });
  // Who used this tab last. After signing in again they return to their address; anyone else
  // starts on their own start page, also when the back button brought back an old address.
  const lastUserId = useRef(null);

  // Everything of the person who leaves goes: running requests are aborted, and because the
  // screens are only mounted while someone is signed in, all their loaded data is dropped.
  const end = useCallback((notice = null) => {
    abortAll();
    setState({ status: 'ready', user: null, notice });
  }, []);

  const signedOut = useEffectEvent((code, message) => {
    if (!state.user) return;
    lastUserId.current = state.user.id;
    end(signedOutNotice(code, message));
  });

  const check = useCallback(async () => {
    setState({ status: 'checking', user: null, notice: null });
    try {
      const { user } = await api.get('/me', { allowUnauthorized: true });
      setState({ status: 'ready', user, notice: null });
    } catch (error) {
      if (error.status !== 401) setState({ status: 'failed', user: null, notice: null });
      else setState({ status: 'ready', user: null, notice: signedOutNotice(error.code, error.message) });
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const { user } = await api.post('/login', { username, password }, { allowUnauthorized: true });
    if (lastUserId.current !== null && lastUserId.current !== user.id) clearAddress();
    setState({ status: 'ready', user, notice: null });
  }, []);

  // Signing out always happens here, even if the server cannot be told.
  const userId = state.user?.id ?? null;
  const logout = useCallback(async () => {
    lastUserId.current = userId;
    try {
      await api.post('/logout', {}, { allowUnauthorized: true });
    } catch {
      // Best effort: the server ends an unused session after 30 minutes anyway.
    } finally {
      clearAddress();
      end();
    }
  }, [end, userId]);

  const updateUser = useCallback((user) => {
    setState((current) => ({ ...current, user }));
  }, []);

  useEffect(() => {
    setSignedOutHandler((code, message) => signedOut(code, message));
    check();
  }, [check]);

  const signedIn = state.user !== null;
  useEffect(() => {
    if (!signedIn) return undefined;
    const timer = setInterval(() => {
      if (idleMs() > IDLE_LIMIT_MS) signedOut('expired');
    }, 10_000);
    return () => clearInterval(timer);
  }, [signedIn]);

  const value = useMemo(() => ({
    ...state, login, logout, updateUser, retry: check,
  }), [state, login, logout, updateUser, check]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export const useSession = () => useContext(SessionContext);
