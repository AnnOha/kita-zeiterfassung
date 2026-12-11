import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { api, isAbort } from '../lib/api.js';
import { useSession } from './session.jsx';

// Loads path whenever it changes. An answer for an earlier path or an earlier reload is thrown
// away, so a slow answer can never overwrite a newer one. data stays undefined until the first
// answer for this path; during reload() the old data stays visible.
export function useQuery(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, path: null, data: undefined, error: null });
  const key = `${path} ${version}`;

  useEffect(() => {
    if (path === null) return undefined;
    const controller = new AbortController();
    let current = true;
    api.get(path, { signal: controller.signal }).then(
      (data) => {
        if (current) setResult({ key, path, data, error: null });
      },
      (error) => {
        if (!current || isAbort(error)) return;
        setResult((previous) => ({
          key, path, data: previous.path === path ? previous.data : undefined, error,
        }));
      },
    );
    return () => {
      current = false;
      controller.abort();
    };
  }, [path, key]);

  const reload = useCallback(() => setVersion((number) => number + 1), []);
  return {
    data: result.path === path ? result.data : undefined,
    error: result.key === key ? result.error : null,
    reload,
  };
}

// One person as GET /users lists them. The signed-in person is known already; others are looked
// up, which only Leitung and Träger may do. undefined while loading or if there is no such person.
export function usePerson(userId) {
  const { user } = useSession();
  const own = userId === user.id;
  const { data } = useQuery(own ? null : '/users');
  if (own) return user;
  return data?.users.find((person) => person.id === userId);
}

// Runs fn as one action: while it is pending, further calls are ignored (double clicks,
// pressing Enter twice). run resolves to true on success and to false on failure; the failure
// is in error (ApiError or InputError, with message and field) until the next run.
export function useMutation(fn) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const busy = useRef(false);
  const latestFn = useRef(fn);
  useEffect(() => {
    latestFn.current = fn;
  });

  const run = useCallback(async (...args) => {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      await latestFn.current(...args);
      return true;
    } catch (failure) {
      if (!isAbort(failure)) setError(failure);
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);

  return { run, pending, error };
}
