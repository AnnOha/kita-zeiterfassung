import { useState } from 'react';
import { useMutation } from '../app/hooks.js';
import { useSession } from '../app/session.jsx';
import { ApiError, api, errorMessage } from '../lib/api.js';
import Avatar from '../ui/Avatar.jsx';
import FieldRow from '../ui/FieldRow.jsx';
import FormError from '../ui/FormError.jsx';
import { IconLogout } from '../ui/icons.jsx';
import ToastRegion, { useToast } from '../ui/Toast.jsx';
import { ROLE_NAMES } from './people/roles.js';

const EMPTY = { currentPassword: '', newPassword: '', repeat: '' };

function Profile({ user }) {
  return (
    <ul className="group">
      <li className="profile">
        <Avatar name={user.displayName} large />
        <div>
          <p className="profile__name">{user.displayName}</p>
          <p className="profile__meta">{`${ROLE_NAMES[user.role]} · Benutzername ${user.username}`}</p>
        </div>
      </li>
    </ul>
  );
}

// label: the short visible text of the design; fullName: what a screen reader says.
function PasswordInput({
  label, fullName, name, values, setValues, error, autoComplete,
}) {
  const id = `password-${name}`;
  return (
    <FieldRow label={label} id={id}>
      <input
        className="input"
        id={id}
        type="password"
        aria-label={fullName}
        autoComplete={autoComplete}
        aria-invalid={error?.field === name || undefined}
        value={values[name]}
        onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      />
    </FieldRow>
  );
}

// The server keeps the session that changed the password. Should it end anyway, signing in
// again with the new password is the way back.
function PasswordForm({ onChanged }) {
  const { logout } = useSession();
  const [values, setValues] = useState(EMPTY);

  const change = useMutation(async () => {
    if (values.newPassword !== values.repeat) {
      throw new ApiError('Die beiden neuen Passwörter sind nicht gleich.', 0, 'repeat');
    }
    await api.post('/password', {
      currentPassword: values.currentPassword, newPassword: values.newPassword,
    });
    try {
      await api.get('/me', { allowUnauthorized: true });
    } catch (failure) {
      if (failure.status !== 401) throw failure;
      await logout();
      return;
    }
    setValues(EMPTY);
    onChanged();
  });

  const inputProps = { values, setValues, error: change.error };
  return (
    // The whole form is the region "Passwort ändern", the button included.
    <form
      className="stack stack--tight"
      aria-labelledby="password-title"
      onSubmit={(event) => {
        event.preventDefault();
        change.run();
      }}
    >
      <section className="section">
        <h2 className="section__title" id="password-title">Passwort ändern</h2>
        <FormError message={change.error && errorMessage(change.error)} />
        <div className="fields">
          <PasswordInput label="Bisheriges" fullName="Bisheriges Passwort" name="currentPassword" autoComplete="current-password" {...inputProps} />
          <PasswordInput label="Neues" fullName="Neues Passwort" name="newPassword" autoComplete="new-password" {...inputProps} />
          <PasswordInput label="Noch einmal" fullName="Neues Passwort noch einmal" name="repeat" autoComplete="new-password" {...inputProps} />
        </div>
        <p className="fields__footer">Mindestens 10 Zeichen. Ein kurzer Satz lässt sich gut merken.</p>
      </section>
      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--large" aria-busy={change.pending || undefined}>
          Passwort ändern
        </button>
      </div>
    </form>
  );
}

function SignOut() {
  const { logout } = useSession();
  const signOut = useMutation(logout);
  return (
    <section className="section">
      <FormError message={signOut.error && errorMessage(signOut.error)} />
      <ul className="group">
        <li>
          <button
            type="button"
            className="row row--danger"
            aria-busy={signOut.pending || undefined}
            onClick={() => signOut.run()}
          >
            <IconLogout />
            <span className="row__text"><span className="row__title">Abmelden</span></span>
          </button>
        </li>
      </ul>
      <p className="fields__footer">Nach 30 Minuten ohne Aktivität wird automatisch abgemeldet.</p>
    </section>
  );
}

export default function PasswordScreen() {
  const { user } = useSession();
  const { toast, show, dismiss } = useToast();
  return (
    <div className="page page--narrow">
      <header className="page-header">
        <div className="page-header__row"><h1 className="title">Konto</h1></div>
      </header>
      <div className="stack">
        <Profile user={user} />
        <PasswordForm onChanged={() => show({ text: 'Passwort geändert.' })} />
        <SignOut />
      </div>
      <ToastRegion toast={toast} onDismiss={dismiss} />
    </div>
  );
}
