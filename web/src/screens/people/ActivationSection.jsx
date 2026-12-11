import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { InputError, api, errorMessage } from '../../lib/api.js';
import { addDays, today } from '../../lib/date.js';
import { formatNumericDate } from '../../lib/format.js';
import { keepsTime } from '../../lib/roles.js';
import ConfirmSheet from '../../ui/ConfirmSheet.jsx';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import { IconLock } from '../../ui/icons.jsx';

function footerText(person, isLastLeitung) {
  if (isLastLeitung) return 'Die letzte aktive Leitung kann nicht deaktiviert werden.';
  const end = person.endDate ? `Letzter Arbeitstag: ${formatNumericDate(person.endDate)}. ` : '';
  if (person.active) return `${end}Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert.`;
  return `${end}Anmelden geht zur Zeit nicht. Alle Zeiten sind gespeichert.`;
}

function DateField({ id, label, value, min, error, field, onChange }) {
  return (
    <div className="fields">
      <FieldRow label={label} id={id}>
        <input
          className="input input--date"
          id={id}
          type="date"
          min={min}
          aria-invalid={error?.field === field || undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </FieldRow>
    </div>
  );
}

// Deactivating asks for the last working day; after it the target is 0 (SPEC §7, endDate).
// Reactivating asks for the first day back. A start after the last working day begins a new
// period of employment, and the days in between count as inactive.
function requestBody(person, date) {
  const time = keepsTime(person.role);
  if (person.active) return time ? { active: false, endDate: date } : { active: false };
  if (!time || !person.endDate) return { active: true };
  if (!date || date <= person.endDate) {
    throw new InputError('Neuer Beginn: Muss nach dem letzten Arbeitstag liegen.', 'startDate');
  }
  return { active: true, startDate: date };
}

export default function ActivationSection({ person, isLastLeitung, onChanged }) {
  const [asking, setAsking] = useState(false);
  const [date, setDate] = useState('');
  const toggle = useMutation(async () => {
    const { user } = await api.patch(`/users/${person.id}`, requestBody(person, date));
    setAsking(false);
    onChanged(user);
  });
  const askDate = keepsTime(person.role) && (person.active || person.endDate);

  // Suggested: today as the last day; back the day after the last day, but not before today.
  function ask() {
    if (person.active) setDate(person.endDate ?? today());
    else setDate(person.endDate >= today() ? addDays(person.endDate, 1) : today());
    setAsking(true);
  }

  const dateField = person.active
    ? (
      <DateField
        id="activation-endDate"
        label="Letzter Arbeitstag"
        field="endDate"
        value={date}
        error={toggle.error}
        onChange={setDate}
      />
    )
    : (
      <DateField
        id="activation-startDate"
        label="Neuer Beginn"
        field="startDate"
        min={person.endDate && addDays(person.endDate, 1)}
        value={date}
        error={toggle.error}
        onChange={setDate}
      />
    );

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
              onClick={() => (askDate || person.active ? ask() : toggle.run())}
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
          title={person.active ? `${person.displayName} deaktivieren?` : `${person.displayName} wieder aktivieren?`}
          confirmLabel={person.active ? 'Deaktivieren' : 'Wieder aktivieren'}
          danger={person.active}
          busy={toggle.pending}
          onConfirm={toggle.run}
          onCancel={() => setAsking(false)}
        >
          <FormError message={toggle.error && errorMessage(toggle.error)} />
          {person.active
            ? <p>Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert. Das Konto lässt sich wieder aktivieren.</p>
            : <p>{`Ausgeschieden nach dem ${formatNumericDate(person.endDate)}. Die Tage bis zum neuen Beginn zählen nicht als Minus.`}</p>}
          {askDate && dateField}
        </ConfirmSheet>
      )}
    </section>
  );
}
