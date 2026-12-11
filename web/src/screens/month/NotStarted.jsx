import { usePerson } from '../../app/hooks.js';
import { formatNumericDate } from '../../lib/format.js';
import { IconCalendar } from '../../ui/icons.jsx';

// The whole month lies before the person's first day.
export default function NotStarted({ userId, name, today }) {
  const startDate = usePerson(userId)?.startDate;
  if (!startDate) return null;
  const started = startDate <= today
    ? `${name} hat am ${formatNumericDate(startDate)} angefangen.`
    : `${name} fängt am ${formatNumericDate(startDate)} an.`;
  return (
    <div className="empty">
      <IconCalendar />
      <p className="empty__text">{started} Davor gibt es keine Zeiten.</p>
    </div>
  );
}
