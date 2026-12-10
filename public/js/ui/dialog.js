// Modal dialogs. The browser keeps the focus inside and returns it when the dialog closes.
import { el, uniqueId } from '../dom.js';
import { isBusy } from './forms.js';

export function openDialog({ title, date, body, actions, method }) {
  const heading = el('h2', { id: uniqueId('dialog') }, title);
  const form = el('form', { method },
    el('div', { class: 'dialog__head' },
      heading, date && el('p', { class: 'dialog__date' }, date)),
    el('div', { class: 'dialog__body' }, body),
    el('div', { class: 'dialog__actions' }, actions));
  const dialog = el('dialog', { class: 'dialog', 'aria-labelledby': heading.id }, form);

  // Escape must not hide a dialog that is still saving, or its error would get lost.
  dialog.addEventListener('cancel', (event) => {
    if (isBusy(form)) event.preventDefault();
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, form };
}

export const cancelButton = () => el('button', {
  type: 'button',
  class: 'btn',
  on: {
    click: ({ currentTarget }) => {
      if (!isBusy(currentTarget.form)) currentTarget.closest('dialog').close();
    },
  },
}, 'Abbrechen');

// Resolves with true if the person confirms.
export function confirmDialog({ title, body, confirmLabel, danger = false }) {
  const { dialog } = openDialog({
    title,
    body,
    method: 'dialog',
    actions: [
      el('button', {
        type: 'submit', class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`, value: 'ok',
      }, confirmLabel),
      // Before something is deleted, Enter alone must not be enough.
      el('button', { type: 'submit', class: 'btn', value: 'cancel', autofocus: danger },
        'Abbrechen'),
    ],
  });
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'));
  });
}

export function closeDialogs() {
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.close();
    dialog.remove();
  }
}
