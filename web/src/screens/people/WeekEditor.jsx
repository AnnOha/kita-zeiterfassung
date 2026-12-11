import { weekdayName } from '../../lib/date.js';
import { formatMinutes } from '../../lib/time.js';
import { dayTarget, isDayOff, weekTarget } from './hours.js';

function Target({ day }) {
  if (isDayOff(day)) return <span className="plan__target is-free">frei</span>;
  const minutes = dayTarget(day);
  return <span className="plan__target">{minutes === null ? '–' : formatMinutes(minutes)}</span>;
}

// showProblems: the server rejected the hours; days that are not a valid working day are marked.
function PlanRow({ day, showProblems, onTime }) {
  const name = weekdayName(day.weekday);
  const wrong = showProblems && !isDayOff(day) && dayTarget(day) === null;
  const timeInput = (key, label) => (
    <input
      className="input input--time"
      type="time"
      aria-label={`${name} ${label}`}
      aria-invalid={(wrong && (key === 'end' || !day.start)) || undefined}
      value={day[key] ?? ''}
      onChange={(event) => onTime(day.weekday, key, event.target.value)}
    />
  );
  return (
    <li className="plan__row">
      <span className="plan__day" aria-hidden="true">{name.slice(0, 2)}</span>
      <div className="plan__times">
        {timeInput('start', 'von')}
        <span className="plan__dash" aria-hidden="true">–</span>
        {timeInput('end', 'bis')}
      </div>
      <Target day={day} />
    </li>
  );
}

// The section "Feste Arbeitszeiten". days: all seven ScheduleDays; a day off has start and end null.
// region: false when a surrounding form is already the region of that name (ScheduleForm).
export default function WeekEditor({
  days, onChange, showProblems = false, region = true,
}) {
  function setTime(weekday, key, value) {
    onChange(days.map((day) => (day.weekday === weekday ? { ...day, [key]: value || null } : day)));
  }

  function copyMonday() {
    const [monday] = days;
    onChange(days.map((day) => (
      day.weekday >= 2 && day.weekday <= 5 ? { ...day, start: monday.start, end: monday.end } : day
    )));
  }

  return (
    <>
      <section className="section" aria-labelledby={region ? 'week-section' : undefined}>
        <h2 className="section__title" id="week-section">Feste Arbeitszeiten</h2>
        <ul className="group">
          {days.map((day) => (
            <PlanRow key={day.weekday} day={day} showProblems={showProblems} onTime={setTime} />
          ))}
          <li className="plan__row plan__total">
            <span />
            <span className="plan__day">Wochensoll</span>
            <span className="plan__target">{formatMinutes(weekTarget(days))}</span>
          </li>
        </ul>
        <p className="fields__footer">Leer = freier Tag. Bei mehr als 6 Stunden gehen 30 Minuten Pause ab.</p>
      </section>
      <button type="button" className="btn btn--plain" onClick={copyMonday}>
        Montag für Dienstag bis Freitag übernehmen
      </button>
    </>
  );
}