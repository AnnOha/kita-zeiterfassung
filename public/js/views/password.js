import { api } from '../api.js';
import { el } from '../dom.js';
import { UserError } from '../errors.js';
import {
  field, fieldByMessage, formError, handleSubmit, submitButton,
} from '../ui/forms.js';
import { showStatus } from '../ui/status.js';

export function passwordView({ app }) {
  const passwordInput = (autocomplete, minlength) => el('input', {
    type: 'password', autocomplete, minlength, required: true,
  });
  const current = passwordInput('current-password');
  const next = passwordInput('new-password', 10);
  const repeat = passwordInput('new-password', 10);
  const error = formError();
  const form = el('form', { class: 'form' },
    error,
    field('Bisheriges Passwort', current),
    field('Neues Passwort', next, {
      hint: 'Mindestens 10 Zeichen. Ein kurzer Satz lässt sich gut merken.',
    }),
    field('Neues Passwort noch einmal', repeat),
    el('div', { class: 'form-actions' }, submitButton('Passwort ändern')));

  handleSubmit(form, error, async () => {
    if (next.value !== repeat.value) {
      throw new UserError('Die beiden neuen Passwörter sind nicht gleich.', { input: repeat });
    }
    await api.post('/password', { currentPassword: current.value, newPassword: next.value });
    try {
      await api.get('/me', { allowUnauthorized: true });
    } catch (failure) {
      if (failure.status !== 401) throw failure;
      app.endSession('Passwort geändert. Bitte mit dem neuen Passwort anmelden.');
      return;
    }
    form.reset();
    showStatus('Passwort geändert.');
  }, fieldByMessage([/aktuelle/, current], [/Passwort muss/, next]));

  return {
    title: 'Passwort ändern',
    content: [el('div', { class: 'page-head' }, el('h1', {}, 'Passwort ändern')), form],
  };
}
