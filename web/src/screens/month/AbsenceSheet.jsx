import { useId, useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import Segmented from '../../ui/Segmented.jsx';
import Sheet from '../../ui/Sheet.jsx';
import { ABSENCE_NAMES } from './day.js';

const TYPES = Object.entries(ABSENCE_NAMES).map(([value, label]) => ({ value, label }));

// Vacation or sick days over a period. The server books only days with a target.
export default function AbsenceSheet({
  userId, today, onBooked, onClose,
}) {
  const [values, setValues] = useState({
    type: 'vacation', from: today, to: today, note: '',
  });
  // "Bis" follows "Von" until it is chosen by hand.
  const [toChosen, setToChosen] = useState(false);
  const id = useId();

  const book = useMutation(async () => {
    const result = await api.post(`/users/${userId}/absences`, values);
    onBooked(values, result);
  });

  const invalid = (name) => book.error?.field === name || undefined;

  function changeFrom(from) {
    const followTo = !toChosen || values.to < from;
    setValues({ ...values, from, to: followTo ? from : values.to });
  }

  function changeTo(to) {
    setToChosen(true);
    setValues({ ...values, to });
  }

  return (
    <Sheet
      title="Urlaub oder Krank eintragen"
      onClose={onClose}
      onSubmit={book.run}
      footer={(
        <>
          <button type="submit" className="btn btn--primary btn--large" aria-busy={book.pending || undefined}>
            Eintragen
          </button>
          <button type="button" className="btn btn--plain sheet__cancel" onClick={onClose}>Abbrechen</button>
        </>
      )}
    >
      <FormError message={book.error && errorMessage(book.error)} />
      <Segmented
        name="type"
        legend="Was?"
        options={TYPES}
        value={values.type}
        onChange={(type) => setValues({ ...values, type })}
      />
      <div className="fields">
        <FieldRow label="Von" id={`${id}-from`}>
          <input
            className="input input--date"
            type="date"
            id={`${id}-from`}
            required
            value={values.from}
            aria-invalid={invalid('from')}
            onChange={(event) => changeFrom(event.target.value)}
          />
        </FieldRow>
        <FieldRow label="Bis" id={`${id}-to`}>
          <input
            className="input input--date"
            type="date"
            id={`${id}-to`}
            required
            min={values.from}
            value={values.to}
            aria-invalid={invalid('to')}
            onChange={(event) => changeTo(event.target.value)}
          />
        </FieldRow>
      </div>
      <div className="fields">
        <FieldRow label="Notiz (freiwillig)" id={`${id}-note`} wide>
          <input
            className="input"
            id={`${id}-note`}
            maxLength={200}
            value={values.note}
            aria-invalid={invalid('note')}
            onChange={(event) => setValues({ ...values, note: event.target.value })}
          />
        </FieldRow>
      </div>
      <p className="fields__footer">
        Nur Arbeitstage werden eingetragen. Wochenenden, freie Tage und Feiertage bleiben leer.
      </p>
    </Sheet>
  );
}
