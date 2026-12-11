import { Link } from '../../app/router.jsx';
import { IconCalendarPlus, IconHistory, IconPrint } from '../../ui/icons.jsx';

// readOnly (Träger): no booking, and printing is the button in the header.
export default function MonthActions({
  userId, month, readOnly, onAddAbsence,
}) {
  return (
    <ul className="actions">
      {!readOnly && (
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
      {!readOnly && (
        <li>
          <button type="button" className="action" onClick={() => window.print()}>
            <IconPrint />
            <span>Drucken</span>
          </button>
        </li>
      )}
    </ul>
  );
}
