import { useEffect, useId, useRef } from 'react';
import { IconClose } from './icons.jsx';

// Opens as a modal dialog while it is mounted. Escape and the close button call onClose; the parent
// then unmounts the sheet, and the focus goes back to whatever had it before (the opening button).
// variant: 'alert' for questions, 'wide' for more room.
export default function Sheet({
  title, subtitle, variant, onClose, onSubmit, footer, children,
}) {
  const dialog = useRef(null);
  const latestOnClose = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    latestOnClose.current = onClose;
  });

  // Unmounting closes the dialog without reporting it. The close event arrives later, so a
  // dialog that was opened again in the meantime (React's StrictMode remounts) ignores it.
  // The dialog is already out of the page then, so the browser cannot restore the focus itself.
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    const closed = () => {
      if (!element.open) latestOnClose.current();
    };
    element.addEventListener('close', closed);
    element.showModal();
    return () => {
      element.removeEventListener('close', closed);
      element.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  function submit(event) {
    event.preventDefault();
    onSubmit?.();
  }

  return (
    <dialog
      ref={dialog}
      className={variant ? `sheet sheet--${variant}` : 'sheet'}
      aria-labelledby={titleId}
    >
      <form className="sheet__form" noValidate onSubmit={submit}>
        <div className="sheet__grabber" />
        <header className="sheet__header">
          <h2 className="sheet__title" id={titleId}>{title}</h2>
          {subtitle && <p className="sheet__subtitle">{subtitle}</p>}
          <button type="button" className="icon-btn sheet__close" aria-label="Schließen" onClick={onClose}>
            <IconClose />
          </button>
        </header>
        <div className="sheet__body">{children}</div>
        <footer className="sheet__footer">{footer}</footer>
      </form>
    </dialog>
  );
}
