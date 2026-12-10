import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { Link, navigate } from '../../app/router.jsx';
import { api, errorMessage } from '../../lib/api.js';
import FormError from '../../ui/FormError.jsx';
import AccountFields from './AccountFields.jsx';
import { draftFrom, toAccountBody } from './account.js';
import { DEFAULT_WEEK } from './hours.js';
import { keepsTime } from './roles.js';
import WeekEditor from './WeekEditor.jsx';

export default function NewPersonForm() {
  const [draft, setDraft] = useState(() => draftFrom(null));
  const [days, setDays] = useState(DEFAULT_WEEK);

  const create = useMutation(async () => {
    const account = toAccountBody(draft, { isNew: true });
    await api.post('/users', keepsTime(draft.role) ? { ...account, days } : account);
    navigate('people');
  });

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        create.run();
      }}
    >
      <FormError message={create.error && errorMessage(create.error)} />
      <AccountFields draft={draft} setDraft={setDraft} error={create.error} days={days} isNew />
      {keepsTime(draft.role) && (
        <WeekEditor days={days} onChange={setDays} showProblems={create.error?.field === 'days'} />
      )}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--large" aria-busy={create.pending || undefined}>
          Person anlegen
        </button>
        <Link to="people" className="btn btn--large">Abbrechen</Link>
      </div>
    </form>
  );
}
