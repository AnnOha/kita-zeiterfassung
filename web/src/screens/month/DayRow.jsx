import { useEffect, useId, useRef } from 'react';
import {
  dayNumber, formatBalance, formatDayLong, formatDayMonth, formatDayShort, formatHours, formatRange,
  weekdayShort,
} from '../../lib/format.js';
import { formatMinutes } from '../../lib/time.js';
import {
  IconHoliday, IconMissing, IconPlus, IconSick, IconVacation,
} from '../../ui/icons.jsx';
import {
  ABSENCE_NAMES, absences, breakMinutes, canAddTime, showsResult, workEntries,
} from './day.js';
import { useDayActions } from './dayActions.js';

const STATE_ICONS = { vacation: IconVacation, sick: IconSick };

// The label names the day and what a tap does; the note stays readable as its description.
function Entry({ label, note, onOpen, children }) {
  const noteId = useId();
  const content = (
    <>
      {children}
      {note && <span className="entry__note" id={noteId}>{note}</span>}
    </>
  );
  if (!onOpen) return <div className="entry">{content}</div>;
  return (
    <button
      type="button"
      className="entry"
      aria-label={label}
      aria-describedby={note ? noteId : undefined}
      onClick={onOpen}
    >
      {content}
    </button>
  );
}

function WorkEntry({ day, entry }) {
  const actions = useDayActions();
  const label = `${formatDayShort(day.date)}, ${entry.start} bis ${entry.end}, ändern`;
  return (
    <Entry label={label} note={entry.note} onOpen={actions && (() => actions.editEntry(day, entry))}>
      <span className="entry__time">{formatRange(entry)}</span>
    </Entry>
  );
}

function AbsenceEntry({ day, entry }) {
  const actions = useDayActions();
  const Icon = STATE_ICONS[entry.type];
  const name = ABSENCE_NAMES[entry.type];
  return (
    <Entry
      label={`${formatDayShort(day.date)}, ${name}, löschen`}
      note={entry.note}
      onOpen={actions && (() => actions.removeAbsence(entry))}
    >
      <span className={`day__state day__state--${entry.type}`}><Icon />{name}</span>
    </Entry>
  );
}

function QuickButton({ day }) {
  const actions = useDayActions();
  return (
    <button
      type="button"
      className="btn btn--small day__quick"
      aria-label={`Wie geplant am ${formatDayMonth(day.date)} eintragen`}
      aria-busy={actions.isPending(day) || undefined}
      onClick={() => actions.asPlanned(day)}
    >
      Wie geplant
    </button>
  );
}

function Plan({ day }) {
  return day.scheduled && <p className="day__plan">Geplant {formatRange(day.scheduled)}</p>;
}

function DayMain({ day, isToday, own }) {
  const actions = useDayActions();
  const blocks = workEntries(day).map((entry) => (
    <WorkEntry key={entry.id} day={day} entry={entry} />
  ));

  switch (day.status) {
    case 'before-start':
      return <p>vor Beginn</p>;
    case 'free':
      return <p>frei</p>;
    case 'missing':
      return (
        <>
          <p className="day__state day__state--missing"><IconMissing />Nicht eingetragen</p>
          <Plan day={day} />
          {actions && day.scheduled && <QuickButton day={day} />}
        </>
      );
    case 'open':
      return (
        <>
          <Plan day={day} />
          {actions && isToday && !own && day.scheduled && <QuickButton day={day} />}
        </>
      );
    case 'holiday':
      return (
        <>
          <p className="day__state day__state--holiday"><IconHoliday />{day.holiday}</p>
          {blocks}
        </>
      );
    default:
      return (
        <>
          {absences(day).map((entry) => (
            <AbsenceEntry key={entry.id} day={day} entry={entry} />
          ))}
          {blocks}
        </>
      );
  }
}

function Meta({ day }) {
  if (!showsResult(day)) return null;
  const pause = breakMinutes(day);
  const parts = [formatHours(day.creditedMin)];
  if (pause > 0) parts.push(`Pause ${formatMinutes(pause)}${day.autoBreakMin > 0 ? ' auto' : ''}`);
  return <p className="day__meta">{parts.join(' · ')}</p>;
}

// Names a figure for screen readers; on screen the column head does that.
function Figure({ label, children }) {
  if (children === false || children === null) return null;
  return <><span className="visually-hidden">{label} </span>{children}</>;
}

function addLabel(day) {
  if (day.status === 'missing') return 'Andere Zeit';
  return workEntries(day).length > 0 ? 'Weitere Zeit' : 'Zeit';
}

export default function DayRow({
  day, today, own, flash, takeFocus,
}) {
  const actions = useDayActions();
  const row = useRef(null);
  const isToday = day.date === today;
  const result = showsResult(day);
  const pause = breakMinutes(day);
  const zero = result && day.balanceMin === 0;
  const className = [
    'day', `day--${day.status}`, day.weekday > 5 && 'is-weekend', isToday && 'is-today',
    flash && 'is-flash',
  ].filter(Boolean).join(' ');

  useEffect(() => {
    if (takeFocus) row.current.focus({ preventScroll: true });
  }, [takeFocus]);

  return (
    <li ref={row} className={className} id={`d-${day.date}`} tabIndex={-1}>
      <p className="day__date">
        <span className="day__wd" aria-hidden="true">{weekdayShort(day.date)}</span>
        <span className="day__num" aria-hidden="true">{dayNumber(day.date)}</span>
        <span className="visually-hidden">{formatDayLong(day.date)}</span>
      </p>
      <div className="day__main">
        <DayMain day={day} isToday={isToday} own={own} />
        <Meta day={day} />
      </div>
      <p className="day__fig day__fig--break">
        <Figure label="Pause">
          {pause > 0 && (
            <>
              {day.autoBreakMin > 0 && <><span className="auto">auto</span> </>}
              {formatMinutes(pause)}
            </>
          )}
        </Figure>
      </p>
      <p className="day__fig day__fig--ist">
        <Figure label="Ist">{result && formatMinutes(day.creditedMin)}</Figure>
      </p>
      <p className="day__fig day__fig--soll">
        <Figure label="Soll">{day.targetMin > 0 && formatMinutes(day.targetMin)}</Figure>
      </p>
      <p className={zero ? 'day__fig day__fig--saldo is-zero' : 'day__fig day__fig--saldo'}>
        <Figure label="Saldo">{result && formatBalance(day.balanceMin)}</Figure>
      </p>
      <div className="day__action">
        {actions && canAddTime(day, today) && (
          <button
            type="button"
            className="icon-btn day__add"
            aria-label={`${addLabel(day)} am ${formatDayMonth(day.date)} eintragen`}
            onClick={() => actions.addTime(day)}
          >
            <IconPlus />
          </button>
        )}
      </div>
    </li>
  );
}
