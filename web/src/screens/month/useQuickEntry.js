import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import { formatDayShort, formatRange } from './day.js';

// "Wie geplant": books the planned times of a day without asking, and offers to take it back.
// onChanged(date, booked) runs after every change; booked is true for the new entry.
export default function useQuickEntry({
  userId, today, onChanged, showToast,
}) {
  const [pendingDate, setPendingDate] = useState(null);

  async function undo(entry) {
    try {
      await api.del(`/entries/${entry.id}`);
      showToast({ text: 'Gelöscht.' });
      onChanged(entry.date);
    } catch (error) {
      showToast({ text: errorMessage(error), error: true });
    }
  }

  const book = useMutation(async (day) => {
    setPendingDate(day.date);
    try {
      const { entry } = await api.post(`/users/${userId}/entries`, {
        date: day.date, ...day.scheduled, breakMin: 0, note: '',
      });
      const when = day.date === today ? 'Heute' : formatDayShort(day.date);
      showToast({
        text: `${when} eingetragen: ${formatRange(entry)}`,
        action: { label: 'Rückgängig', run: () => undo(entry) },
      });
      onChanged(day.date, true);
    } catch (error) {
      showToast({ text: errorMessage(error), error: true });
    } finally {
      setPendingDate(null);
    }
  });

  return {
    asPlanned: book.run,
    isPending: (day) => day.date === pendingDate,
  };
}
