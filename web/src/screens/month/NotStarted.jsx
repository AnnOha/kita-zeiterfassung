import { useQuery } from '../../app/hooks.js';
import { IconCalendar } from '../../ui/icons.jsx';
import { formatPlainDate } from './day.js';

function useStartDate(userId, own, ownStartDate) {
  const { data } = useQuery(own ? null : '/users');
  if (own) return ownStartDate;
  return data?.users.find((person) => person.id === userId)?.startDate;
}

// The whole month lies before the person's first day.
export default function NotStarted({
  userId, own, ownStartDate, name, today,
}) {
  const startDate = useStartDate(userId, own, ownStartDate);
  if (!startDate) return null;
  const started = startDate <= today
    ? `${name} hat am ${formatPlainDate(startDate)} angefangen.`
    : `${name} fängt am ${formatPlainDate(startDate)} an.`;
  return (
    <div className="empty">
      <IconCalendar />
      <p className="empty__text">{started} Davor gibt es keine Zeiten.</p>
    </div>
  );
}
