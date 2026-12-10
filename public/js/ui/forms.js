import { el, lockButton, uniqueId } from '../dom.js';
import { errorMessage, isAbort } from '../errors.js';

// Label, input and optional hint. hint may be a text node that the caller updates later.
export function field(label, control, { hint, short = false } = {}) {
  control.id ||= uniqueId('field');
  const note = hint && el('p', { class: 'hint', id: `${control.id}-hint` }, hint);
  if (note) control.setAttribute('aria-describedby', note.id);
  return el('div', { class: short ? 'field field--short' : 'field' },
    el('label', { for: control.id }, label), control, note);
}

export const noteInput = (value = '') => el('input', { maxlength: 200, value });

export const submitButton = (text) => (
  el('button', { type: 'submit', class: 'btn btn--primary' }, text)
);

export const formError = () => el('p', { class: 'form-error', role: 'alert', hidden: true });

// The server only sends a text; this finds the field it is talking about.
// rules: [[pattern, input], …], the first match wins.
export const fieldByMessage = (...rules) => (error) => (
  rules.find(([pattern]) => pattern.test(error.message))?.[1]
);

export const isBusy = (form) => form.getAttribute('aria-busy') === 'true';

// Runs one request of a form: nothing else of the form can be started meanwhile, and a failure
// is shown in errorBox with its field marked.
export async function runInForm(form, errorBox, button, send, fieldFor = () => undefined) {
  if (isBusy(form)) return;
  errorBox.hidden = true;
  for (const input of form.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
  }
  form.setAttribute('aria-busy', 'true');
  const release = lockButton(button);

  let failure;
  try {
    await send();
  } catch (error) {
    if (!isAbort(error)) failure = error;
  }
  form.removeAttribute('aria-busy');
  release();
  if (!failure) return;

  errorBox.textContent = errorMessage(failure);
  errorBox.hidden = false;
  const culprit = failure.input ?? fieldFor(failure);
  culprit?.setAttribute('aria-invalid', 'true');
  culprit?.focus();
}

export function handleSubmit(form, errorBox, send, fieldFor) {
  form.addEventListener('input', (event) => event.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const button = event.submitter ?? form.querySelector('[type="submit"]');
    runInForm(form, errorBox, button, send, fieldFor);
  });
}
