import { useEffect, useRef } from 'react';
import { formatDayLong, formatHours, formatRange } from '../../lib/format.js';
import { IconCheck } from '../../ui/icons.jsx';
import { workEntries } from './day.js';
import { useDayActions } from './dayActions.js';

function TimeSpan({ start, end }) {
  return <>{start}<span className="today__dash">–</span>{end}</>;
}

function Open({ day }) {
  const actions = useDayActions();
  return (
    <>
      <div>
        <h2 className="today__eyebrow" id="today-title">Heute, {formatDayLong(day.date)}</h2>
        <p className="today__time"><TimeSpan {...day.scheduled} /></p>
        <p className="today__sub">Geplant · {formatHours(day.targetMin)}</p>
      </div>
      <div className="today__actions">
        <button
          type="button"
          className="btn btn--primary btn--large"
          aria-busy={actions.isPending(day) || undefined}
          onClick={() => actions.asPlanned(day)}
        >
          <IconCheck />
          Wie geplant eintragen
        </button>
        <button type="button" className="btn btn--large" onClick={() => actions.addTime(day)}>
          Andere Zeit
        </button>
      </div>
    </>
  );
}

function Done({ day }) {
  const actions = useDayActions();
  const blocks = workEntries(day);
  const single = blocks.length === 1;
  return (
    <>
      <div>
        <h2 className="today__eyebrow" id="today-title">Heute, {formatDayLong(day.date)}</h2>
        <p className={single ? 'today__time' : 'today__time today__time--small'}>
          {single ? <TimeSpan {...blocks[0]} /> : blocks.map(formatRange).join(', ')}
        </p>
        <p className="today__sub">
          <IconCheck className="today__check" />
          Eingetragen · {formatHours(day.workedMin)}
        </p>
      </div>
      <div className="today__actions">
        {single && (
          <button type="button" className="btn btn--large" onClick={() => actions.editEntry(day, blocks[0])}>
            Ändern
          </button>
        )}
        <button type="button" className="btn btn--large" onClick={() => actions.addTime(day)}>
          Weitere Zeit
        </button>
      </div>
    </>
  );
}

// Today in the own month: open with the planned times, or done with what was recorded.
// takeFocus: the card's first button gets the focus (after "Wie geplant" and after taking it back),
// also once the new state has arrived from the server.
export default function TodayCard({ day, justDone, takeFocus }) {
  const card = useRef(null);
  useEffect(() => {
    if (takeFocus) card.current?.querySelector('.today__actions button')?.focus();
  }, [takeFocus, day.status]);

  if (day.status === 'open' && day.scheduled) {
    return (
      <section className="today" aria-labelledby="today-title" ref={card}>
        <Open day={day} />
      </section>
    );
  }
  if (day.status !== 'worked') return null;
  return (
    <section
      className={justDone ? 'today today--done today--just-done' : 'today today--done'}
      aria-labelledby="today-title"
      ref={card}
    >
      <Done day={day} />
    </section>
  );
}
