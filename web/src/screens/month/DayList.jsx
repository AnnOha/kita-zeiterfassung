import { monthOf } from '../../lib/date.js';
import { formatMinutes } from '../../lib/time.js';
import DayRow from './DayRow.jsx';
import {
  dayNumber, formatBalance, formatHours, monthName,
} from './day.js';
import { splitIntoWeeks, weekBalance } from './weeks.js';

function weekTitle(number, days, month) {
  const first = dayNumber(days[0].date);
  const last = dayNumber(days.at(-1).date);
  const range = first === last ? `${first}.` : `${first}.–${last}.`;
  return `KW ${number} · ${range} ${monthName(month)}`;
}

function Week({ number, days, data, own, actions, flashDate }) {
  const titleId = `kw-${number}`;
  const balance = weekBalance(days);
  return (
    <section className="week" aria-labelledby={titleId}>
      <header className="week__header">
        <h3 className="week__title" id={titleId}>{weekTitle(number, days, data.month)}</h3>
        {balance !== null && (
          <p className="week__sum">Woche <b className="num">{formatBalance(balance)}</b></p>
        )}
      </header>
      <ol className="group">
        {days.map((day) => (
          <DayRow
            key={day.date}
            day={day}
            today={data.today}
            own={own}
            actions={actions}
            flash={day.date === flashDate}
          />
        ))}
      </ol>
    </section>
  );
}

function Totals({ month, today, totals }) {
  const thisMonth = monthOf(today);
  return (
    <div className="group">
      {month <= thisMonth && (
        <div className="total">
          <p className="total__label">
            {month === thisMonth ? 'Summe bisher' : `Summe ${monthName(month)}`}
          </p>
          <p className="total__detail">
            {formatMinutes(totals.creditedMin)} von {formatHours(totals.targetMin)}
          </p>
          <p className="total__saldo num">{formatBalance(totals.balanceMin)}</p>
        </div>
      )}
      <div className="total total--plain">
        <p className="total__label">Soll im ganzen {monthName(month)}</p>
        <p className="total__detail">{formatHours(totals.plannedTargetMin)}</p>
      </div>
    </div>
  );
}

export default function DayList({ data, own, actions, flashDate }) {
  const hasAutoBreak = data.days.some((day) => day.autoBreakMin > 0);
  return (
    <div className="days">
      <div className="days__head" aria-hidden="true">
        <span />
        <span />
        <span>Pause</span>
        <span>Ist</span>
        <span>Soll</span>
        <span>+/−</span>
        <span />
      </div>
      {splitIntoWeeks(data.days).map((week) => (
        <Week
          key={week.number}
          number={week.number}
          days={week.days}
          data={data}
          own={own}
          actions={actions}
          flashDate={flashDate}
        />
      ))}
      <Totals month={data.month} today={data.today} totals={data.totals} />
      {hasAutoBreak && (
        <p className="section__footer">
          <span className="auto">auto</span> = 30 Minuten Pause automatisch abgezogen, weil mehr
          als 6 Stunden gearbeitet wurde.
        </p>
      )}
    </div>
  );
}
