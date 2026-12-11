import { createPortal } from 'react-dom';
import { addMonths, formatDate, formatMonth, monthOf } from '../../lib/date.js';
import { formatMinutes } from '../../lib/time.js';
import {
  formatBalance, formatDays, formatNumericDate, formatRange, monthName,
} from '../../lib/format.js';
import { breakMinutes, showsResult, workEntries } from './day.js';

function workText(day) {
  const blocks = workEntries(day).map(formatRange).join(', ');
  switch (day.status) {
    case 'before-start': return '';
    case 'vacation': return 'Urlaub';
    case 'sick': return blocks ? `${blocks}, krank` : 'Krank';
    case 'holiday': return blocks || 'Feiertag';
    case 'missing': return 'fehlt';
    default: return blocks;
  }
}

function Row({ day }) {
  const result = showsResult(day);
  const pause = breakMinutes(day);
  const off = day.weekday > 5 || day.status === 'holiday' || day.status === 'free';
  const remarks = [day.holiday, ...day.entries.map((entry) => entry.note)].filter(Boolean);
  const className = [off && 'is-off', day.weekday === 1 && 'is-week-start'].filter(Boolean).join(' ');

  return (
    <tr className={className || undefined}>
      <th scope="row">{formatDate(day.date)}</th>
      <td>{workText(day)}</td>
      <td className="c-num">{pause > 0 && formatMinutes(pause)}</td>
      <td className="c-num">{result && formatMinutes(day.creditedMin)}</td>
      <td className="c-num">{day.targetMin > 0 && formatMinutes(day.targetMin)}</td>
      <td className="c-num">{result && formatBalance(day.balanceMin)}</td>
      <td className="c-note">{remarks.join(', ')}</td>
    </tr>
  );
}

function Line({ label, value, result = false }) {
  return (
    <div className={result ? 'timesheet__result' : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Totals({ data }) {
  const { month, today, days, totals } = data;
  const scope = month < monthOf(today) ? monthName(month) : 'bisher';
  const count = (status) => days.filter((day) => day.status === status && day.targetMin > 0).length;
  return (
    <div className="timesheet__totals">
      <dl>
        <Line label={`Ist ${scope}`} value={formatMinutes(totals.creditedMin)} />
        <Line label={`Soll ${scope}`} value={formatMinutes(totals.targetMin)} />
        <Line label={`Saldo ${scope}`} value={formatBalance(totals.balanceMin)} />
        <Line label={`Übertrag aus ${monthName(addMonths(month, -1))}`} value={formatBalance(data.carryInMin)} />
        <Line label="Neuer Stand" value={formatBalance(data.carryOutMin)} result />
      </dl>
      <dl>
        <Line label={`Urlaubstage im ${monthName(month)}`} value={count('vacation')} />
        <Line label={`Krankheitstage im ${monthName(month)}`} value={count('sick')} />
        <Line
          label={`Resturlaub ${month.slice(0, 4)} (Stand ${formatNumericDate(today)})`}
          value={formatDays(data.vacation.remaining)}
          result
        />
      </dl>
    </div>
  );
}

// The printed "Arbeitszeitnachweis". It has to sit next to .app, which it replaces on paper.
export default function Timesheet({ data }) {
  const { month, today } = data;
  return createPortal(
    <section className="timesheet" aria-label="Arbeitszeitnachweis">
      <header className="timesheet__head">
        <div>
          <h1>Arbeitszeitnachweis</h1>
          <p className="timesheet__org">Kita Sonnenschein</p>
        </div>
        <dl className="timesheet__fields">
          <dt>Name</dt>
          <dd>{data.user.displayName}</dd>
          <dt>Monat</dt>
          <dd>{formatMonth(month)}</dd>
        </dl>
      </header>
      {month >= monthOf(today) && (
        <p className="timesheet__open">
          Zwischenstand vom {formatNumericDate(today)}. Der Monat ist noch nicht abgeschlossen.
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th scope="col">Tag</th>
            <th scope="col">Arbeitszeit</th>
            <th scope="col" className="c-num">Pause</th>
            <th scope="col" className="c-num">Ist</th>
            <th scope="col" className="c-num">Soll</th>
            <th scope="col" className="c-num">+/−</th>
            <th scope="col" className="c-note">Anmerkung</th>
          </tr>
        </thead>
        <tbody>
          {data.days.map((day) => <Row key={day.date} day={day} />)}
        </tbody>
      </table>
      <Totals data={data} />
      <div className="timesheet__signatures">
        <p>Datum, Unterschrift Mitarbeiter/in</p>
        <p>Datum, Unterschrift Leitung</p>
      </div>
      <p className="timesheet__foot">Ausgedruckt am {formatNumericDate(today)}</p>
    </section>,
    document.body,
  );
}
