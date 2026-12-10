import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import ConfirmSheet from '../../ui/ConfirmSheet.jsx';
import FormError from '../../ui/FormError.jsx';
import { IconLock } from '../../ui/icons.jsx';

function footerText(person, isLastLeitung) {
  if (isLastLeitung) return 'Die letzte aktive Leitung kann nicht deaktiviert werden.';
  if (person.active) return 'Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert.';
  return 'Anmelden geht zur Zeit nicht. Alle Zeiten sind gespeichert.';
}

// Deactivating asks first; activating again does not, because nothing is lost either way.
export default function ActivationSection({ person, isLastLeitung, onChanged }) {
  const [asking, setAsking] = useState(false);
  const toggle = useMutation(async () => {
    const { user } = await api.patch(`/users/${person.id}`, { active: !person.active });
    setAsking(false);
    onChanged(user);
  });

  return (
    <section className="section" aria-labelledby="activation-section">
      <h2 className="section__title" id="activation-section">Konto</h2>
      {!asking && <FormError message={toggle.error && errorMessage(toggle.error)} />}
      {!isLastLeitung && (
        <ul className="group">
          <li>
            <button
              type="button"
              className={person.active ? 'row row--danger' : 'row'}
              aria-busy={toggle.pending || undefined}
              onClick={() => (person.active ? setAsking(true) : toggle.run())}
            >
              <IconLock />
              <span className="row__text">
                <span className="row__title">{person.active ? 'Konto deaktivieren' : 'Wieder aktivieren'}</span>
              </span>
            </button>
          </li>
        </ul>
      )}
      <p className="fields__footer">{footerText(person, isLastLeitung)}</p>
      {asking && (
        <ConfirmSheet
          title={`${person.displayName} deaktivieren?`}
          confirmLabel="Deaktivieren"
          danger
          busy={toggle.pending}
          onConfirm={toggle.run}
          onCancel={() => setAsking(false)}
        >
          <FormError message={toggle.error && errorMessage(toggle.error)} />
          <p>Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert. Das Konto lässt sich wieder aktivieren.</p>
        </ConfirmSheet>
      )}
    </section>
  );
}
