import { addMonths, monthOf } from '../../lib/date.js';
import {
  dayUnit, formatBalance, formatCount, monthName,
} from '../../lib/format.js';

export default function Summary({ data }) {
  const { month, today, vacation } = data;
  const running = month === monthOf(today);
  return (
    <section className="summary" aria-label="Stundenkonto und Urlaub">
      <div className="summary__item">
        <h2 className="summary__label">Stundenstand</h2>
        <p className="summary__value">{formatBalance(data.carryOutMin)}</p>
        <dl className="summary__lines">
          <div>
            <dt>Übertrag<span className="summary__long"> aus {monthName(addMonths(month, -1))}</span></dt>
            <dd>{formatBalance(data.carryInMin)}</dd>
          </div>
          <div>
            <dt>{monthName(month)}{running && <span className="summary__long"> bisher</span>}</dt>
            <dd>{formatBalance(data.totals.balanceMin)}</dd>
          </div>
        </dl>
      </div>
      <div className="summary__item">
        <h2 className="summary__label">Resturlaub {month.slice(0, 4)}</h2>
        <p className="summary__value">
          {formatCount(vacation.remaining)}{' '}
          <span className="summary__unit">{dayUnit(vacation.remaining)}</span>
        </p>
        <dl className="summary__lines">
          <div><dt>genommen</dt><dd>{vacation.taken}</dd></div>
          <div><dt>geplant</dt><dd>{vacation.planned}</dd></div>
          <div><dt>von</dt><dd>{vacation.entitlement}</dd></div>
        </dl>
      </div>
    </section>
  );
}
