import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  abortAll, api, idleMs, setExpiredHandler,
} from '../lib/api.js';

const IDLE_LIMIT_MS = 30 * 60 * 1000;
const EXPIRED = 'Aus Sicherheitsgründen abgemeldet, weil 30 Minuten nichts passiert ist.';

const SessionContext = createContext(null);

// state.status: 'checking' (asking the server), 'failed' (server not reachable), 'ready'.
export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'checking', user: null, notice: null });
  // Whoever was signed out by the timeout returns to the same address after signing in again.
  const expiredUserId = useRef(null);

  // Everything of the person who leaves goes: running requests are aborted, and because the
  // screens are only mounted while someone is signed in, all their loaded data is dropped.
  const end = useCallback((notice = null) => {
    abortAll();
    setState({ status: 'ready', user: null, notice });
  }, []);

  const currentUser = useRef(null);
  useEffect(() => {
    currentUser.current = state.user;
  }, [state.user]);

  const expire = useCallback(() => {
    if (!currentUser.current) return;
    expiredUserId.current = currentUser.current.id;
    end(EXPIRED);
  }, [end]);

  const check = useCallback(async () => {
    setState({ status: 'checking', user: null, notice: null });
    try {
      const { user } = await api.get('/me', { allowUnauthorized: true });
      setState({ status: 'ready', user, notice: null });
    } catch (error) {
      setState({ status: error.status === 401 ? 'ready' : 'failed', user: null, notice: null });
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const { user } = await api.post('/login', { username, password }, { allowUnauthorized: true });
    // Only the person whose session just expired returns to her address. Anyone else starts on
    // her own month: an address left over in the history (Back after signing out, a reload)
    // belongs to the previous person on this shared PC.
    if (expiredUserId.current !== user.id) {
      history.replaceState(null, '', location.pathname);
    }
    expiredUserId.current = null;
    setState({ status: 'ready', user, notice: null });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/logout', {}, { allowUnauthorized: true });
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    expiredUserId.current = null;
    history.replaceState(null, '', location.pathname);
    end();
  }, [end]);

  const updateUser = useCallback((user) => {
    setState((current) => ({ ...current, user }));
  }, []);

  useEffect(() => {
    setExpiredHandler(expire);
    check();
  }, [check, expire]);

  const signedIn = state.user !== null;
  useEffect(() => {
    if (!signedIn) return undefined;
    const timer = setInterval(() => {
      if (idleMs() > IDLE_LIMIT_MS) expire();
    }, 10_000);
    return () => clearInterval(timer);
  }, [signedIn, expire]);

  const value = useMemo(() => ({
    ...state, login, logout, updateUser, retry: check,
  }), [state, login, logout, updateUser, check]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

export const useSession = () => useContext(SessionContext);
