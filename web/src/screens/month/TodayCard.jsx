import { IconCheck } from '../../ui/icons.jsx';
import {
  formatDayLong, formatHours, formatRange, workEntries,
} from './day.js';

function TimeSpan({ start, end }) {
  return <>{start}<span className="today__dash">–</span>{end}</>;
}

function Open({ day, actions }) {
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

function Done({ day, actions }) {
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

// The most frequent action of the app: recording today as planned with one tap.
export default function TodayCard({ day, actions, justDone }) {
  if (day.status === 'open' && day.scheduled) {
    return (
      <section className="today" aria-labelledby="today-title">
        <Open day={day} actions={actions} />
      </section>
    );
  }
  if (day.status !== 'worked') return null;
  return (
    <section
      className={justDone ? 'today today--done today--just-done' : 'today today--done'}
      aria-labelledby="today-title"
    >
      <Done day={day} actions={actions} />
    </section>
  );
}
