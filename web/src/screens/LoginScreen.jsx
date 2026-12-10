import { useState } from 'react';
import { useMutation } from '../app/hooks.js';
import { useSession } from '../app/session.jsx';
import { errorMessage } from '../lib/api.js';
import FieldRow from '../ui/FieldRow.jsx';
import FormError from '../ui/FormError.jsx';
import { IconInfo, IconSun } from '../ui/icons.jsx';

function Notice({ text }) {
  return (
    <div className="callout callout--info" role="status">
      <IconInfo />
      <div className="callout__body">
        <p className="callout__text">{text}</p>
      </div>
    </div>
  );
}

export default function LoginScreen() {
  const { login, notice } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const signIn = useMutation(() => login(username, password));
  const invalid = (name) => signIn.error?.field === name || undefined;

  return (
    <main className="login">
      <div className="login__panel">
        <div className="login__brand">
          <IconSun />
          <h1 className="login__name">Kita Sonnenschein</h1>
          <p className="login__sub">Arbeitszeiten</p>
        </div>
        {notice && <Notice text={notice} />}
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            signIn.run();
          }}
        >
          <FormError message={signIn.error && errorMessage(signIn.error)} />
          <div className="fields">
            <FieldRow label="Benutzername" id="login-username">
              <input
                className="input"
                id="login-username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                required
                aria-invalid={invalid('username')}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </FieldRow>
            <FieldRow label="Passwort" id="login-password">
              <input
                className="input"
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={invalid('password')}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </FieldRow>
          </div>
          <button
            type="submit"
            className="btn btn--primary btn--large btn--block"
            aria-busy={signIn.pending || undefined}
          >
            Anmelden
          </button>
        </form>
        <p className="login__hint">Passwort vergessen? Die Leitung kann ein neues setzen.</p>
      </div>
    </main>
  );
}
