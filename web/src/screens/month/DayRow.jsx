import { useEffect, useRef } from 'react';
import { formatMinutes } from '../../lib/time.js';
import {
  IconHoliday, IconMissing, IconPlus, IconSick, IconVacation,
} from '../../ui/icons.jsx';
import {
  ABSENCE_NAMES, absences, breakMinutes, canAddTime, dayNumber, formatBalance, formatHours,
  formatDayMonth, formatDayShort, formatRange, showsResult, weekdayShort, workEntries,
} from './day.js';

const STATE_ICONS = { vacation: IconVacation, sick: IconSick };

function Entry({ label, onOpen, children }) {
  if (!onOpen) return <div className="entry">{children}</div>;
  return (
    <button type="button" className="entry" aria-label={label} onClick={onOpen}>
      {children}
    </button>
  );
}

function WorkEntry({ day, entry, actions }) {
  const label = `${formatDayShort(day.date)}, ${entry.start} bis ${entry.end}, ändern`;
  return (
    <Entry label={label} onOpen={actions && (() => actions.editEntry(day, entry))}>
      <span className="entry__time">{formatRange(entry)}</span>
      {entry.note && <span className="entry__note">{entry.note}</span>}
    </Entry>
  );
}

function AbsenceEntry({ day, entry, actions }) {
  const Icon = STATE_ICONS[entry.type];
  const name = ABSENCE_NAMES[entry.type];
  return (
    <Entry
      label={`${formatDayShort(day.date)}, ${name}, löschen`}
      onOpen={actions && (() => actions.removeAbsence(entry))}
    >
      <span className={`day__state day__state--${entry.type}`}><Icon />{name}</span>
      {entry.note && <span className="entry__note">{entry.note}</span>}
    </Entry>
  );
}

function QuickButton({ day, actions }) {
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

function DayMain({ day, isToday, own, actions }) {
  const blocks = workEntries(day).map((entry) => (
    <WorkEntry key={entry.id} day={day} entry={entry} actions={actions} />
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
          {actions && day.scheduled && <QuickButton day={day} actions={actions} />}
        </>
      );
    case 'open':
      return (
        <>
          <Plan day={day} />
          {actions && isToday && !own && day.scheduled && <QuickButton day={day} actions={actions} />}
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
            <AbsenceEntry key={entry.id} day={day} entry={entry} actions={actions} />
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

function addLabel(day) {
  if (day.status === 'missing') return 'Andere Zeit';
  return workEntries(day).length > 0 ? 'Weitere Zeit' : 'Zeit';
}

export default function DayRow({
  day, today, own, actions, flash,
}) {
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
    if (flash) row.current.focus({ preventScroll: true });
  }, [flash]);

  return (
    <li ref={row} className={className} id={`d-${day.date}`} tabIndex={-1}>
      <p className="day__date">
        <span className="day__wd">{weekdayShort(day.date)}</span>
        <span className="day__num">{dayNumber(day.date)}</span>
      </p>
      <div className="day__main">
        <DayMain day={day} isToday={isToday} own={own} actions={actions} />
        <Meta day={day} />
      </div>
      <p className="day__fig day__fig--break">
        {day.autoBreakMin > 0 && <><span className="auto">auto</span> </>}
        {pause > 0 && formatMinutes(pause)}
      </p>
      <p className="day__fig day__fig--ist">{result && formatMinutes(day.creditedMin)}</p>
      <p className="day__fig day__fig--soll">{day.targetMin > 0 && formatMinutes(day.targetMin)}</p>
      <p className={zero ? 'day__fig day__fig--saldo is-zero' : 'day__fig day__fig--saldo'}>
        {result && formatBalance(day.balanceMin)}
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
