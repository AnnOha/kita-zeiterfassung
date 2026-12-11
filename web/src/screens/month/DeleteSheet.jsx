import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import ConfirmSheet from '../../ui/ConfirmSheet.jsx';
import FormError from '../../ui/FormError.jsx';
import { formatDayLong, formatRange } from '../../lib/format.js';
import { ABSENCE_NAMES } from './day.js';

// Asks before an entry is deleted: a block of work, or one day of vacation or sickness.
export default function DeleteSheet({ entry, onDeleted, onClose }) {
  const remove = useMutation(async () => {
    await api.del(`/entries/${entry.id}`);
    onDeleted(entry.date);
  });
  const work = entry.type === 'work';
  const what = work ? `${formatDayLong(entry.date)}, ${formatRange(entry)}` : formatDayLong(entry.date);

  return (
    <ConfirmSheet
      title={work ? 'Zeit löschen?' : `${ABSENCE_NAMES[entry.type]} löschen?`}
      confirmLabel="Löschen"
      danger
      busy={remove.pending}
      onConfirm={remove.run}
      onCancel={onClose}
    >
      <FormError message={remove.error && errorMessage(remove.error)} />
      <p><strong>{what}</strong></p>
      <p>Die Änderung bleibt im Änderungsverlauf sichtbar.</p>
    </ConfirmSheet>
  );
}
