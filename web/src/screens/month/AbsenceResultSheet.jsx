import Sheet from '../../ui/Sheet.jsx';
import { formatDayShort } from '../../lib/format.js';

// Shown when the server left out working days of the period, with its reason for each.
export default function AbsenceResultSheet({ title, skipped, onClose }) {
  return (
    <Sheet
      title={title}
      onClose={onClose}
      onSubmit={onClose}
      footer={<button type="submit" className="btn btn--primary btn--large">Schließen</button>}
    >
      <p>Nicht eingetragen:</p>
      <ul className="sheet__list">
        {skipped.map((day) => <li key={day.date}>{formatDayShort(day.date)}: {day.reason}</li>)}
      </ul>
    </Sheet>
  );
}
