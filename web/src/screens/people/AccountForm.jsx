import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import FormError from '../../ui/FormError.jsx';
import AccountFields from './AccountFields.jsx';
import { draftFrom, toAccountBody } from './account.js';

// Name, login, role and time account of an existing person, saved with PATCH.
// own: the signed-in Leitung edits herself.
export default function AccountForm({
  person, own, lockRole, days, onSaved,
}) {
  const [draft, setDraft] = useState(() => draftFrom(person));

  const save = useMutation(async () => {
    const { user } = await api.patch(`/users/${person.id}`, toAccountBody(draft, { isNew: false, own }));
    setDraft({ ...draft, password: '', currentPassword: '' });
    onSaved(user);
  });

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        save.run();
      }}
    >
      <FormError message={save.error && errorMessage(save.error)} />
      <AccountFields
        draft={draft}
        setDraft={setDraft}
        error={save.error}
        days={days}
        own={own}
        lockRole={lockRole}
      />
      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--large" aria-busy={save.pending || undefined}>
          Änderungen speichern
        </button>
      </div>
    </form>
  );
}
