import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconMissing } from './icons.jsx';

const SHOWN_MS = 10_000;

// toast: { text, error?, action?: { label, run } }. A new toast replaces the one before.
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((next) => setToast({ ...next, key: Date.now() }), []);
  const dismiss = useCallback(() => setToast(null), []);
  return { toast, show, dismiss };
}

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

// The live region stays in place while its screen is shown, so screen readers announce changes.
export default function ToastRegion({ toast, onDismiss }) {
  return createPortal(
    <div className="toast-region" role="status" aria-live="polite">
      {toast && <Toast key={toast.key} toast={toast} onDismiss={onDismiss} />}
    </div>,
    document.body,
  );
}
