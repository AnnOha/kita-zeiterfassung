import { useId, useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import { formatDate } from '../../lib/date.js';
import { formatHours } from '../../lib/format.js';
import { workedMinutes } from '../../lib/time.js';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import Sheet from '../../ui/Sheet.jsx';
import { workEntries } from './day.js';

function initialValues(day, entry) {
  if (entry) return { ...entry, breakMin: String(entry.breakMin) };
  const suggestion = workEntries(day).length === 0 && day.scheduled;
  return {
    start: suggestion ? suggestion.start : '',
    end: suggestion ? suggestion.end : '',
    breakMin: '0',
    note: '',
  };
}

// Adds a block of work to day, or changes entry if one is given.
export default function EntrySheet({
  userId, day, entry, onSaved, onDelete, onClose,
}) {
  const [values, setValues] = useState(() => initialValues(day, entry));
  const id = useId();
  const others = workEntries(day).filter((block) => block.id !== entry?.id);
  // With other blocks on the day the break rule spans all of them; the server shows the result.
  const preview = others.length === 0 ? workedMinutes(values) : null;

  const save = useMutation(async () => {
    const body = {
      date: day.date,
      start: values.start,
      end: values.end,
      breakMin: Number(values.breakMin),
      note: values.note,
    };
    if (entry) await api.put(`/entries/${entry.id}`, body);
    else await api.post(`/users/${userId}/entries`, body);
    onSaved(day.date);
  });

  const field = (name) => ({
    id: `${id}-${name}`,
    value: values[name],
    'aria-invalid': save.error?.field === name || undefined,
    onChange: (event) => setValues({ ...values, [name]: event.target.value }),
  });

  return (
    <Sheet
      title={entry ? 'Zeit ändern' : 'Zeit eintragen'}
      subtitle={formatDate(day.date, 'long')}
      onClose={onClose}
      onSubmit={save.run}
      footer={(
        <>
          <button type="submit" className="btn btn--primary btn--large" aria-busy={save.pending || undefined}>
            Speichern
          </button>
          <button type="button" className="btn btn--plain sheet__cancel" onClick={onClose}>Abbrechen</button>
          {entry && (
            <button type="button" className="btn btn--plain btn--danger sheet__delete" onClick={() => onDelete(entry)}>
              Eintrag löschen
            </button>
          )}
        </>
      )}
    >
      <FormError message={save.error && errorMessage(save.error)} />
      <div className="fields">
        <FieldRow label="Von" id={`${id}-start`}>
          <input className="input input--time" type="time" required {...field('start')} />
        </FieldRow>
        <FieldRow label="Bis" id={`${id}-end`}>
          <input className="input input--time" type="time" required {...field('end')} />
        </FieldRow>
        <FieldRow label="Pause" id={`${id}-breakMin`}>
          <input className="input input--number" type="number" min="0" step="1" inputMode="numeric" {...field('breakMin')} />
          <span className="fields__unit">Min.</span>
        </FieldRow>
      </div>
      <div className="fields">
        <FieldRow label="Notiz (freiwillig)" id={`${id}-note`} wide>
          <input className="input" maxLength={200} {...field('note')} />
        </FieldRow>
      </div>
      {preview !== null && (
        <p className="sheet__result"><span>Arbeitszeit</span><b>{formatHours(preview)}</b></p>
      )}
      <p className="fields__footer">
        Bei mehr als 6 Stunden werden 30 Minuten Pause automatisch abgezogen, bei mehr als 9 Stunden 45.
      </p>
    </Sheet>
  );
}
