import {
  formatBalance, formatDayShort, formatDays, formatNumericDate, weekParts,
} from '../../lib/format.js';
import { ROLE_NAMES } from '../../lib/roles.js';
import { IconArrowRight } from '../../ui/icons.jsx';
import { ABSENCE_NAMES } from '../month/day.js';

const ACTIONS = { create: 'neu eingetragen', update: 'geändert', delete: 'gelöscht' };

const ACCOUNT_FIELDS = {
  username: 'Benutzername',
  displayName: 'Name',
  role: 'Rolle',
  active: 'Konto',
  vacationDays: 'Urlaubstage pro Jahr',
  startDate: 'Beginn',
  endDate: 'Letzter Arbeitstag',
  openingBalanceMin: 'Stundenstand bei Beginn',
  inactivePeriod: 'Inaktive Zeit',
  password: 'Passwort',
};

const dateOrDash = (date) => (date ? formatNumericDate(date) : '–');

const ACCOUNT_VALUES = {
  role: (role) => ROLE_NAMES[role],
  active: (active) => (active ? 'aktiv' : 'deaktiviert'),
  vacationDays: formatDays,
  startDate: dateOrDash,
  endDate: dateOrDash,
  openingBalanceMin: formatBalance,
  inactivePeriod: (period) => `${formatNumericDate(period.from)} bis ${formatNumericDate(period.to)}`,
};

// One side of a work or absence entry. Parts that differ from the other side are set in bold.
function EntryState({ entry, other }) {
  const differs = (key) => Boolean(other) && entry[key] !== other[key];
  const mark = (key, text) => (differs(key) ? <strong>{text}</strong> : text);
  if (entry.type !== 'work') return mark('type', ABSENCE_NAMES[entry.type]);
  return (
    <>
      {differs('date') && <>{mark('date', formatDayShort(entry.date))} </>}
      {mark('start', entry.start)}–{mark('end', entry.end)}
      {(entry.breakMin > 0 || differs('breakMin')) && <>, {mark('breakMin', `Pause ${entry.breakMin} Min.`)}</>}
    </>
  );
}

function ScheduleState({ rule, other }) {
  const parts = weekParts(rule.days);
  if (parts.length === 0) return 'keine festen Zeiten';
  const otherParts = other ? weekParts(other.days) : parts;
  return parts.map((part, index) => (
    <span key={part}>
      {index > 0 && ', '}
      {otherParts.includes(part) ? part : <strong>{part}</strong>}
    </span>
  ));
}

function AccountState({ field, value }) {
  return (ACCOUNT_VALUES[field] ?? String)(value);
}

function State({ change, side }) {
  const value = change[side];
  const other = change[side === 'before' ? 'after' : 'before'];
  if (change.kind === 'schedule') return <ScheduleState rule={value} other={other} />;
  if (change.kind === 'account') return <AccountState field={change.field} value={value} />;
  return <EntryState entry={value} other={other} />;
}

function title(change) {
  if (change.kind === 'schedule') return `Arbeitszeiten ab ${formatNumericDate(change.date)}`;
  if (change.kind === 'account') return ACCOUNT_FIELDS[change.field] ?? change.field;
  return formatDayShort(change.date);
}

function Diff({ change }) {
  const { before, after } = change;
  if (before === null && after === null) return null;
  return (
    <p className="change__diff">
      {before !== null && (
        <del className="change__before">
          <span className="visually-hidden">Vorher </span>
          <State change={change} side="before" />
        </del>
      )}
      {before !== null && after !== null && <IconArrowRight className="change__arrow" />}
      {after !== null && (
        <ins className="change__after">
          <span className="visually-hidden">Nachher </span>
          <State change={change} side="after" />
        </ins>
      )}
    </p>
  );
}

function Note({ change }) {
  if (change.kind !== 'entry') return null;
  const { before, after } = change;
  const note = (after ?? before).note;
  if (!note) return null;
  const changed = before && after && before.note !== after.note;
  return <p className="change__note">{changed ? <strong>{note}</strong> : note}</p>;
}

export default function ChangeItem({ change, time }) {
  return (
    <li className="change">
      <span className="change__time">{time}</span>
      <div className="change__body">
        <p className="change__title">
          <b>{title(change)}</b>{' '}
          <span className={change.action === 'delete' ? 'change__what change__what--delete' : 'change__what'}>
            {ACTIONS[change.action]}
          </span>
        </p>
        <Diff change={change} />
        <Note change={change} />
        <p className="change__by">{change.actorName}</p>
      </div>
    </li>
  );
}
