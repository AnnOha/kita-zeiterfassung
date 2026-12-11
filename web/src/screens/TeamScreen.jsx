import { useQuery } from '../app/hooks.js';
import { Link } from '../app/router.jsx';
import { useSession } from '../app/session.jsx';
import { formatMonth, monthOf, today } from '../lib/date.js';
import { formatDays, formatNumericDate, monthName as nameOfMonth } from '../lib/format.js';
import { formatMinutes } from '../lib/time.js';
import Avatar from '../ui/Avatar.jsx';
import { IconPrint } from '../ui/icons.jsx';
import LoadError from '../ui/LoadError.jsx';
import Loading from '../ui/Loading.jsx';
import MonthStepper from '../ui/MonthStepper.jsx';

function TeamRow({ row, month, monthName, ownId }) {
  const link = row.userId === ownId
    ? { to: 'month', params: { month } }
    : { to: 'person-month', params: { userId: row.userId, month } };

  return (
    <tr>
      <th scope="row">
        <Link {...link} className="person-cell">
          <Avatar name={row.displayName} />
          <span>{row.displayName}</span>
        </Link>
      </th>
      <td className="c-num" data-label="Ist">{formatMinutes(row.creditedMin)}</td>
      <td className="c-num" data-label="Soll">{formatMinutes(row.targetMin)}</td>
      <td className="c-num" data-label={monthName}>{formatMinutes(row.balanceMin, { sign: true })}</td>
      <td className="c-num" data-label="Stand">{formatMinutes(row.carryOutMin, { sign: true })}</td>
      <td className="c-num" data-label="Resturlaub">{formatDays(row.vacationRemaining)}</td>
      <td className="c-num" data-label="Fehlt">
        {row.missingDays > 0
          ? <span className="flag">{formatDays(row.missingDays)}</span>
          : <span className="muted" aria-label="nichts">–</span>}
      </td>
    </tr>
  );
}

function TeamTable({ rows, month, ownId }) {
  const monthName = nameOfMonth(month);
  return (
    <div className="group">
      <table className="table">
        <caption className="visually-hidden">{`Stunden und Resturlaub im ${formatMonth(month)}`}</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="c-num">Ist</th>
            <th scope="col" className="c-num">Soll</th>
            <th scope="col" className="c-num">{monthName}</th>
            <th scope="col" className="c-num">Stand</th>
            <th scope="col" className="c-num">Resturlaub</th>
            <th scope="col" className="c-num">Fehlt</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => <TeamRow key={row.userId} row={row} month={month} monthName={monthName} ownId={ownId} />)}
        </tbody>
      </table>
    </div>
  );
}

export default function TeamScreen({ month: chosenMonth }) {
  const { user } = useSession();
  const month = chosenMonth ?? monthOf(today());
  const { data, error, reload } = useQuery(`/overview?month=${month}`);

  let content = <Loading />;
  if (error) content = <LoadError error={error} retry={reload} />;
  else if (data) content = <TeamTable rows={data.rows} month={month} ownId={user.id} />;

  return (
    <div className="page page--medium">
      <p className="print-only">{`Kita Sonnenschein, Stand ${formatNumericDate(today())}`}</p>
      <header className="page-header">
        <div className="page-header__row">
          <h1 className="title">
            {'Team '}
            <span className="title__aside">{formatMonth(month)}</span>
          </h1>
          <MonthStepper to="team" month={month} />
          <button type="button" className="btn page-header__action no-print" onClick={() => window.print()}>
            <IconPrint />
            Drucken
          </button>
        </div>
        {month === monthOf(today()) && (
          <p className="page-header__note">Heute zählt erst mit Eintrag. Fehlende Tage zählen als Minus.</p>
        )}
      </header>
      {content}
      {data && (
        <p className="section__footer">Stand = Übertrag plus Saldo des Monats. Ein Tipp auf den Namen öffnet den Monat.</p>
      )}
    </div>
  );
}
