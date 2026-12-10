import AbsenceResultSheet from './AbsenceResultSheet.jsx';
import AbsenceSheet from './AbsenceSheet.jsx';
import DeleteSheet from './DeleteSheet.jsx';
import EntrySheet from './EntrySheet.jsx';

// The one sheet that is open on the month, described by sheet.kind.
export default function MonthSheet({
  sheet, userId, today, onChanged, onBooked, onDelete, onClose,
}) {
  switch (sheet.kind) {
    case 'entry':
      return (
        <EntrySheet
          userId={userId}
          day={sheet.day}
          entry={sheet.entry}
          onSaved={(date) => onChanged(date, 'Gespeichert.')}
          onDelete={onDelete}
          onClose={onClose}
        />
      );
    case 'delete':
      return (
        <DeleteSheet
          entry={sheet.entry}
          onDeleted={(date) => onChanged(date, 'Gelöscht.')}
          onClose={onClose}
        />
      );
    case 'absence':
      return <AbsenceSheet userId={userId} today={today} onBooked={onBooked} onClose={onClose} />;
    case 'skipped':
      return <AbsenceResultSheet title={sheet.title} skipped={sheet.skipped} onClose={onClose} />;
    default:
      return null;
  }
}
