import { weekdayName } from '../../lib/date.js';
import { formatMinutes } from '../../lib/time.js';
import { dayTarget, isDayOff, weekTarget } from './hours.js';

function Target({ day }) {
  if (isDayOff(day)) return <span className="plan__target is-free">frei</span>;
  const minutes = dayTarget(day);
  return <span className="plan__target">{minutes === null ? '–' : formatMinutes(minutes)}</span>;
}

// wrong: the server rejected the hours of this day.
function PlanRow({ day, wrong, onTime }) {
  const name = weekdayName(day.weekday);
  const timeInput = (key, label) => (
    <input
      className="input input--time"
      type="time"
      aria-label={`${name} ${label}`}
      aria-invalid={wrong || undefined}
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

// The day the server's error is about (field 'days' with weekday, SPEC §7). Without a weekday,
// every day whose times give no working day is marked.
function isWrong(day, error) {
  if (error?.field !== 'days') return false;
  if (error.weekday) return day.weekday === error.weekday;
  return !isDayOff(day) && dayTarget(day) === null;
}

// The section "Feste Arbeitszeiten". days: all seven ScheduleDays; a day off has start and end null.
export default function WeekEditor({ days, onChange, error = null }) {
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
      <section className="section" aria-labelledby="week-section">
        <h2 className="section__title" id="week-section">Feste Arbeitszeiten</h2>
        <ul className="group">
          {days.map((day) => (
            <PlanRow key={day.weekday} day={day} wrong={isWrong(day, error)} onTime={setTime} />
          ))}
          <li className="plan__row plan__total">
            <span />
            <span className="plan__day">Wochensoll</span>
            <span className="plan__target">{formatMinutes(weekTarget(days))}</span>
          </li>
        </ul>
        <p className="fields__footer">
          Leer = freier Tag. Bei mehr als 6 Stunden gehen 30 Minuten Pause ab, bei mehr als 9 Stunden 45.
        </p>
      </section>
      <button type="button" className="btn btn--plain" onClick={copyMonday}>
        Montag für Dienstag bis Freitag übernehmen
      </button>
    </>
  );
}