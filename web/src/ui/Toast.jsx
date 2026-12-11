import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconMissing } from './icons.jsx';

const SHOWN_MS = 10_000;

const ToastContext = createContext(null);

// show({ text, error?, action?: { label, run } }) replaces the toast before; dismiss() hides it.
export const useToast = () => useContext(ToastContext);

function Toast({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  function act() {
    onDismiss();
    toast.action.run();
  }

  return (
    <div className={toast.error ? 'toast toast--error' : 'toast'}>
      {toast.error ? <IconMissing /> : <IconCheck />}
      <span className="toast__text">{toast.text}</span>
      {toast.action && (
        <button type="button" className="toast__action" onClick={act}>{toast.action.label}</button>
      )}
    </div>
  );
}

// One live region for the whole app, always in the page, so screen readers announce every toast
// and a toast outlives the screen that showed it (an undo after changing the month).
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const show = useCallback((next) => setToast({ ...next, key: Date.now() }), []);
  const dismiss = useCallback(() => setToast(null), []);
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={value}>
      {children}
      {createPortal(
        <div className="toast-region" role="status" aria-live="polite">
          {toast && <Toast key={toast.key} toast={toast} onDismiss={dismiss} />}
        </div>,
        document.body,
      )}
    </ToastContext>
  );
}
