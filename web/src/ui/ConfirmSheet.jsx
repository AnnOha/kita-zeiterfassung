import Sheet from './Sheet.jsx';

// A question before something that is hard to undo. danger: the button is red (deleting,
// deactivating). busy: the answer is being sent.
export default function ConfirmSheet({
  title, confirmLabel, danger = false, busy = false, onConfirm, onCancel, children,
}) {
  return (
    <Sheet
      title={title}
      variant="alert"
      onClose={onCancel}
      onSubmit={onConfirm}
      footer={(
        <>
          <button
            type="submit"
            className={danger ? 'btn btn--danger-fill btn--large' : 'btn btn--primary btn--large'}
            aria-busy={busy || undefined}
            disabled={busy}
          >
            {confirmLabel}
          </button>
          <button type="button" className="btn btn--large sheet__cancel" onClick={onCancel}>Abbrechen</button>
        </>
      )}
    >
      {children}
    </Sheet>
  );
}
