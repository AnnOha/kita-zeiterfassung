import { Link } from '../../app/router.jsx';
import { IconCalendarPlus, IconHistory, IconPrint } from '../../ui/icons.jsx';

// onAddAbsence is missing when the month may only be looked at.
export default function MonthActions({ userId, month, onAddAbsence }) {
  return (
    <ul className="actions">
      {onAddAbsence && (
        <li>
          <button type="button" className="action" onClick={onAddAbsence}>
            <IconCalendarPlus />
            <span>Urlaub oder Krank eintragen</span>
          </button>
        </li>
      )}
      <li>
        <Link to="history" params={{ userId, month }} className="action">
          <IconHistory />
          <span>Änderungsverlauf</span>
        </Link>
      </li>
      <li>
        <button type="button" className="action" onClick={() => window.print()}>
          <IconPrint />
          <span>Drucken</span>
        </button>
      </li>
    </ul>
  );
}
