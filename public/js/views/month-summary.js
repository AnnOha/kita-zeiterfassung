// What stands above the table: balance, today's strip and the missing days.
import {
  addMonths, formatShort, formatWeekdayDate, monthName, monthOf,
} from '../dates.js';
import { el } from '../dom.js';
import {
  balanceClass, formatBalance, formatDays, formatRange,
} from '../format.js';
import { workEntries } from './day.js';

const MISSING_SHOWN = 5;

export function ledger({ month, today, carryInMin, carryOutMin, totals, vacation }) {
  const line = (label, minutes, className) => el('div', { class: className },
    el('dt', {}, label),
    el('dd', { class: balanceClass(minutes) }, formatBalance(minutes)));
  const running = month === monthOf(today);

  return el('dl', { class: 'ledger' },
    line(`Übertrag aus ${monthName(addMonths(month, -1))}`, carryInMin),
    line(running ? `${monthName(month)} bisher` : monthName(month), totals.balanceMin),
    line('Neuer Stand', carryOutMin, 'ledger__total'),
    el('div', { class: 'ledger__vacation' },
      el('dt', {}, `Resturlaub ${month.slice(0, 4)}`),
      el('dd', {}, formatDays(vacation.remaining))),
    el('div', { class: 'ledger__detail' },
      el('dt', { class: 'visually-hidden' }, 'Aufteilung'),
      el('dd', {}, `Anspruch ${vacation.entitlement}, genommen ${vacation.taken}, `
        + `geplant ${vacation.planned}`)));
}

// A link to a row of the table. The address stays as it is, because the hash selects the view.
function dayLink(date, text) {
  return el('a', {
    href: `#d-${date}`,
    on: {
      click: (event) => {
        event.preventDefault();
        const row = document.getElementById(`d-${date}`);
        row.scrollIntoView();
        row.focus({ preventScroll: true });
      },
    },
  }, text);
}

// The most frequent action, right at the top. day is today, or undefined in another month.
export function todayStrip(day, actions) {
  let text;
  let buttons;
  if (day?.status === 'open') {
    text = `Geplant ${formatRange(day.scheduled)}`;
    buttons = [
      el('button', {
        type: 'button',
        class: 'btn btn--primary',
        on: { click: (event) => actions.asPlanned(event.currentTarget, day) },
      }, 'Wie geplant'),
      el('button', { type: 'button', class: 'btn', on: { click: () => actions.addTime(day) } },
        'Andere Zeit'),
    ];
  } else if (day?.status === 'worked') {
    const blocks = workEntries(day);
    text = `Eingetragen: ${blocks.map(formatRange).join(', ')}`;
    buttons = blocks.length > 1
      ? dayLink(day.date, 'Zur heutigen Zeile')
      : el('button', {
        type: 'button', class: 'btn', on: { click: () => actions.editEntry(day, blocks[0]) },
      }, 'Ändern');
  } else {
    return null;
  }

  return el('section', { class: 'today', 'aria-label': 'Heute' },
    el('p', { class: 'today__text' },
      el('span', { class: 'today__date' }, `Heute, ${formatWeekdayDate(day.date)}`), ` ${text}`),
    el('div', { class: 'today__actions' }, buttons));
}

export function missingNotice(days) {
  const missing = days.filter((day) => day.status === 'missing');
  if (missing.length === 0) return null;
  const links = missing.slice(0, MISSING_SHOWN)
    .flatMap((day, index) => [index > 0 && ', ', dayLink(day.date, formatShort(day.date))]);
  const more = missing.length - MISSING_SHOWN;

  return el('p', { class: 'notice notice--missing' },
    links,
    more > 0 && ` und ${more} weitere`,
    missing.length === 1
      ? ' fehlt noch. Der Tag zählt als Minus, bis er eingetragen ist.'
      : ' fehlen noch. Diese Tage zählen als Minus, bis sie eingetragen sind.');
}
