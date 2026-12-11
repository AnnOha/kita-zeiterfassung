import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { InputError, api, errorMessage } from '../../lib/api.js';
import {
  formatDayShort, formatDays, formatPeriod, formatPersons,
} from '../../lib/format.js';
import { keepsTime } from '../../lib/roles.js';
import ConfirmSheet from '../../ui/ConfirmSheet.jsx';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import Sheet from '../../ui/Sheet.jsx';

function PeriodSheet({ period, setPeriod, error, onNext, onClose }) {
  const invalid = (name) => error?.field === name || undefined;

  function changeFrom(from) {
    const to = !period.to || period.to < from ? from : period.to;
    setPeriod({ ...period, from, to });
  }

  return (
    <Sheet
      title="Sommerschließzeit"
      onClose={onClose}
      onSubmit={onNext}
      footer={(
        <>
          <button type="submit" className="btn btn--primary btn--large">Für alle eintragen</button>
          <button type="button" className="btn btn--plain sheet__cancel" onClick={onClose}>Abbrechen</button>
        </>
      )}
    >
      <FormError message={error && errorMessage(error)} />
      <p>Trägt für alle aktiven Personen Urlaub ein. Wochenenden, freie Tage und Feiertage bleiben leer.</p>
      <div className="fields">
        <FieldRow label="Von" id="closure-from">
          <input
            className="input input--date"
            id="closure-from"
            type="date"
            aria-invalid={invalid('from')}
            value={period.from}
            onChange={(event) => changeFrom(event.target.value)}
          />
        </FieldRow>
        <FieldRow label="Bis" id="closure-to">
          <input
            className="input input--date"
            id="closure-to"
            type="date"
            min={period.from}
            aria-invalid={invalid('to')}
            value={period.to}
            onChange={(event) => setPeriod({ ...period, to: event.target.value })}
          />
        </FieldRow>
      </div>
      <div className="fields">
        <FieldRow label="Notiz" id="closure-note" wide>
          <input
            className="input"
            id="closure-note"
            maxLength={200}
            aria-invalid={invalid('note')}
            value={period.note}
            onChange={(event) => setPeriod({ ...period, note: event.target.value })}
          />
        </FieldRow>
      </div>
    </Sheet>
  );
}

function summary({ created, skipped }) {
  if (created === 0 && skipped.length === 0) return 'In diesem Zeitraum liegt kein Arbeitstag.';
  return `${formatDays(created)} Urlaub eingetragen.`;
}

function ResultSheet({ result, names, onClose }) {
  return (
    <Sheet
      title={summary(result)}
      variant="alert"
      onClose={onClose}
      onSubmit={onClose}
      footer={<button type="submit" className="btn btn--primary btn--large">Schließen</button>}
    >
      <p>Nicht eingetragen:</p>
      <ul className="sheet__list">
        {result.skipped.map((day) => (
          <li key={`${day.userId} ${day.date}`}>
            {`${names.get(day.userId)}, ${formatDayShort(day.date)}: ${day.reason}`}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

// Asks for the period, then asks once more, because taking it back is only possible day by day.
// onBooked(text) reports a result without skipped days; skipped days are listed in a sheet.
export default function ClosureSheet({ users, onClose, onBooked }) {
  const [period, setPeriod] = useState({ from: '', to: '', note: 'Sommerschließzeit' });
  const [step, setStep] = useState('period');
  const [result, setResult] = useState(null);
  const [problem, setProblem] = useState(null);
  const staff = users.filter((user) => user.active && keepsTime(user.role)).length;
  const names = new Map(users.map((user) => [user.id, user.displayName]));

  const book = useMutation(async () => {
    const answer = await api.post('/closures', period);
    if (answer.skipped.length === 0) onBooked(summary(answer));
    else setResult(answer);
  });

  function next() {
    if (!period.from) setProblem(new InputError('Von: Bitte ein gültiges Datum angeben.', 'from'));
    else if (!period.to) setProblem(new InputError('Bis: Bitte ein gültiges Datum angeben.', 'to'));
    else {
      setProblem(null);
      setStep('confirm');
    }
  }

  async function confirm() {
    if (!await book.run()) setStep('period');
  }

  if (result) return <ResultSheet result={result} names={names} onClose={onClose} />;
  if (step === 'confirm') {
    return (
      <ConfirmSheet
        title="Für alle Urlaub eintragen?"
        confirmLabel="Für alle eintragen"
        busy={book.pending}
        onConfirm={confirm}
        onCancel={() => setStep('period')}
      >
        <p>
          <strong>{formatPeriod(period.from, period.to)}</strong>
          {`, für ${formatPersons(staff)}.`}
        </p>
        <p>Zurücknehmen geht nur einzeln, Tag für Tag.</p>
      </ConfirmSheet>
    );
  }
  return (
    <PeriodSheet
      period={period}
      setPeriod={setPeriod}
      error={problem ?? book.error}
      onNext={next}
      onClose={onClose}
    />
  );
}
