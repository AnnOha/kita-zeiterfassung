import { Link } from '../app/router.jsx';
import { addMonths, formatMonth } from '../lib/date.js';
import { IconChevronLeft, IconChevronRight } from './icons.jsx';

// Previous and next month on the route `to`; params are the route's other parameters.
export default function MonthStepper({ to, params = {}, month }) {
  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);
  return (
    <nav className="stepper" aria-label="Monat wechseln">
      <Link to={to} params={{ ...params, month: previous }} className="stepper__btn" aria-label={formatMonth(previous)}>
        <IconChevronLeft />
      </Link>
      <Link to={to} params={{ ...params, month: next }} className="stepper__btn" aria-label={formatMonth(next)}>
        <IconChevronRight />
      </Link>
    </nav>
  );
}
