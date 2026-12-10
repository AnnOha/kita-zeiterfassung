import { api } from '../api.js';
import { el } from '../dom.js';
import {
  field, formError, handleSubmit, submitButton,
} from '../ui/forms.js';

// notice explains why someone ended up here, for example after the session expired.
export function loginPage({ notice, onSignedIn }) {
  const username = el('input', {
    id: 'username', name: 'username', autocomplete: 'username', autocapitalize: 'none',
    spellcheck: 'false', required: true,
  });
  const password = el('input', {
    name: 'password', type: 'password', autocomplete: 'current-password', required: true,
  });
  const error = formError();
  const form = el('form', {},
    error,
    field('Benutzername', username),
    field('Passwort', password),
    submitButton('Anmelden'));

  handleSubmit(form, error, async () => {
    const { user } = await api.post('/login',
      { username: username.value, password: password.value }, { allowUnauthorized: true });
    onSignedIn(user);
  }, (failure) => (failure.status === 401 ? password : undefined));

  return {
    title: 'Anmelden',
    className: 'login',
    content: [
      el('div', { class: 'login__head' },
        el('h1', {}, 'Kita Sonnenschein'),
        el('p', {}, 'Arbeitszeiten')),
      notice && el('p', { class: 'notice notice--info', role: 'status' }, notice),
      form,
      el('p', { class: 'hint' }, 'Passwort vergessen? Die Leitung kann ein neues setzen.'),
    ],
  };
}
