import { Link } from '../../app/router.jsx';
import { monthOf, today } from '../../lib/date.js';
import { IconChevronLeft, IconEye, IconPrint } from '../../ui/icons.jsx';
import MonthStepper from '../../ui/MonthStepper.jsx';
import { monthName } from '../../lib/format.js';

// own: the signed-in person's month. Otherwise someone else's, opened from the team.
export default function MonthHeader({
  userId, month, name, own, readOnly,
}) {
  const route = own ? { to: 'month', params: {} } : { to: 'person-month', params: { userId } };
  return (
    <header className="page-header">
      {!own && (
        <Link to="team" params={{ month }} className="backlink">
          <IconChevronLeft />
          <span>Team</span>
        </Link>
      )}
      {name && <p className="page-header__eyebrow">{name}</p>}
      <div className="page-header__row">
        <h1 className="title">
          {monthName(month)} <span className="title__aside">{month.slice(0, 4)}</span>
        </h1>
        <MonthStepper to={route.to} params={route.params} month={month} />
        {!own && month !== monthOf(today()) && (
          <Link to={route.to} params={route.params} className="btn btn--small">Zum aktuellen Monat</Link>
        )}
        {readOnly && (
          <button type="button" className="btn btn--primary page-header__action" onClick={() => window.print()}>
            <IconPrint />
            Drucken
          </button>
        )}
      </div>
      {!own && (readOnly
        ? <p className="page-header__note"><IconEye /><span>Nur ansehen und drucken.</span></p>
        : <p className="page-header__note">Änderungen werden mit dem eigenen Namen gespeichert.</p>)}
    </header>
  );
}
