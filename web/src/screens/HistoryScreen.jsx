import { useQuery } from '../app/hooks.js';
import { Link } from '../app/router.jsx';
import { useSession } from '../app/session.jsx';
import { formatMonth, formatTimestamp, today } from '../lib/date.js';
import { IconChevronLeft, IconHistory } from '../ui/icons.jsx';
import LoadError from '../ui/LoadError.jsx';
import Loading from '../ui/Loading.jsx';
import MonthStepper from '../ui/MonthStepper.jsx';
import ChangeItem from './month/ChangeItem.jsx';
import { formatDayLong } from './month/day.js';

// Changes grouped by the local day on which they were made, in the order of the server.
function groupByDay(changes) {
  const groups = [];
  for (const change of changes) {
    const day = today(new Date(change.at));
    if (groups.at(-1)?.day !== day) groups.push({ day, changes: [] });
    groups.at(-1).changes.push(change);
  }
  return groups;
}

function ChangeList({ changes, month }) {
  if (changes.length === 0) {
    return (
      <div className="empty">
        <IconHistory />
        <p className="empty__title">Nichts geändert</p>
        <p className="empty__text">Im {formatMonth(month)} wurde noch nichts geändert.</p>
      </div>
    );
  }
  return (
    <div className="stack">
      {groupByDay(changes).map((group) => (
        <section key={group.day} className="section">
          <h2 className="section__title">{formatDayLong(group.day)}</h2>
          <ul className="group">
            {group.changes.map((change, index) => (
              <ChangeItem key={`${change.at}-${index}`} change={change} time={formatTimestamp(change.at).slice(-5)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function usePersonName(userId, own) {
  const { user } = useSession();
  const { data } = useQuery(own ? null : '/users');
  if (own) return user.displayName;
  return data?.users.find((person) => person.id === userId)?.displayName;
}

export default function HistoryScreen({ userId, month }) {
  const { user } = useSession();
  const own = userId === user.id && user.role !== 'traeger';
  const name = usePersonName(userId, own);
  const { data, error, reload } = useQuery(`/users/${userId}/history?month=${month}`);
  const back = own ? { to: 'month', params: { month } } : { to: 'person-month', params: { userId, month } };

  return (
    <div className="page">
      <header className="page-header">
        <Link {...back} className="backlink">
          <IconChevronLeft />
          <span>{own ? 'Mein Monat' : 'Monat'}</span>
        </Link>
        {name && <p className="page-header__eyebrow">{name}</p>}
        <div className="page-header__row">
          <h1 className="title">Änderungen</h1>
          <MonthStepper to="history" params={{ userId }} month={month} />
        </div>
        <p className="page-header__note">{formatMonth(month)}, neueste zuerst.</p>
      </header>
      {error && <LoadError error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && <ChangeList changes={data.changes} month={month} />}
    </div>
  );
}
