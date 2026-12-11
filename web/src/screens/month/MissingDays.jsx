import { IconMissing } from '../../ui/icons.jsx';
import { formatDayShort } from '../../lib/format.js';

const SHOWN = 5;

// The address part after '#' belongs to the router, so the link only scrolls to the row.
function jumpTo(event, date) {
  event.preventDefault();
  const row = document.getElementById(`d-${date}`);
  row.scrollIntoView({ block: 'center' });
  row.focus({ preventScroll: true });
}

export default function MissingDays({ days }) {
  const missing = days.filter((day) => day.status === 'missing');
  if (missing.length === 0) return null;
  const one = missing.length === 1;
  const more = missing.length - SHOWN;

  return (
    <div className="callout callout--attention">
      <IconMissing />
      <div className="callout__body">
        <p className="callout__title">
          {one ? 'Ein Tag fehlt noch' : `${missing.length} Tage fehlen noch`}
        </p>
        <p className="callout__text">
          {one
            ? 'Er zählt als Minus, bis er eingetragen ist.'
            : 'Sie zählen als Minus, bis sie eingetragen sind.'}
        </p>
        <div className="callout__links">
          {missing.slice(0, SHOWN).map((day) => (
            <a key={day.date} className="chip" href={`#d-${day.date}`} onClick={(event) => jumpTo(event, day.date)}>
              {formatDayShort(day.date)}
            </a>
          ))}
          {more > 0 && <span className="callout__text">und {more} weitere</span>}
        </div>
      </div>
    </div>
  );
}
