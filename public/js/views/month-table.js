// The table with one row per day. actions is null if the month may only be looked at.
import { formatDayMonth, formatMonth, monthName, monthOf, weekdayShort } from '../dates.js';
import { classes, columnHeader, el } from '../dom.js';
import {
  ABSENCE_NAMES, balanceClass, formatBalance, formatDuration, formatRange,
} from '../format.js';
import { absences, breakMinutes, showsResult, workEntries } from './day.js';

const COLUMNS = [
  ['c-date', 'Tag'],
  ['c-plan', 'Geplant'],
  ['c-entry', 'Eingetragen'],
  ['c-num c-break', 'Pause'],
  ['c-num c-actual', 'Ist'],
  ['c-num c-target', 'Soll'],
  ['c-num c-balance', '+/−'],
];

const linkButton = (text, label, onClick) => el('button', {
  type: 'button', class: 'link-btn', 'aria-label': label, on: { click: onClick },
}, text);

const stamp = (text) => el('span', { class: 'stamp' }, text);
const note = (entry) => entry.note && el('span', { class: 'block__note' }, entry.note);

function absenceLine(day, entry, actions) {
  const name = ABSENCE_NAMES[entry.type];
  return el('li', { class: 'block' },
    stamp(name),
    actions && linkButton('Löschen', `${name} am ${formatDayMonth(day.date)} löschen`,
      (event) => actions.removeAbsence(event.currentTarget, entry)),
    note(entry));
}

function workLine(day, entry, actions) {
  return el('li', { class: 'block' },
    el('span', { class: 'block__time' }, formatRange(entry)),
    actions && linkButton('Ändern',
      `${formatRange(entry)} am ${formatDayMonth(day.date)} ändern`,
      () => actions.editEntry(day, entry)),
    note(entry));
}

// "Wie geplant" and "Andere Zeit" for today and for days that are missing.
function quickEntry(day, actions) {
  const date = formatDayMonth(day.date);
  const missing = day.status === 'missing';
  if (!missing && !actions) return null;
  return el('div', { class: 'quick' },
    missing && el('span', { class: 'day__missing' }, 'fehlt'),
    actions && [
      el('button', {
        type: 'button',
        class: 'btn btn--small',
        'aria-label': `Wie geplant am ${date} eintragen`,
        on: { click: (event) => actions.asPlanned(event.currentTarget, day) },
      }, 'Wie geplant'),
      linkButton('Andere Zeit', `Andere Zeit am ${date} eintragen`, () => actions.addTime(day)),
    ]);
}

const needsEntry = (day, isToday) => (
  day.status === 'missing' || (day.status === 'open' && isToday)
);

function entryContent(day, isToday, actions) {
  if (day.status === 'before-start') return el('span', { class: 'muted' }, 'vor Beginn');
  if (day.status === 'free') return el('span', { class: 'muted' }, 'frei');
  if (needsEntry(day, isToday)) return quickEntry(day, actions);

  const lines = [
    day.holiday && el('li', { class: 'block' },
      stamp('Feiertag'), el('span', {}, day.holiday)),
    ...absences(day).map((entry) => absenceLine(day, entry, actions)),
    ...workEntries(day).map((entry) => workLine(day, entry, actions)),
  ].filter(Boolean);
  return lines.length > 0 && el('ul', { class: 'blocks' }, lines);
}

// No work can be added before the start or on vacation; missing days and today offer it already.
const offersMoreTime = (day, isToday) => (
  !['before-start', 'vacation'].includes(day.status) && !needsEntry(day, isToday)
);

function dayRow(day, today, actions) {
  const isToday = day.date === today;
  const breakTotal = breakMinutes(day);
  const result = showsResult(day);

  return el('tr', {
    id: `d-${day.date}`,
    tabindex: -1,
    class: classes('day', `day--${day.status}`, day.weekday > 5 && 'is-weekend',
      day.weekday === 1 && 'is-week-start', isToday && 'is-today'),
  },
  el('th', { scope: 'row', class: 'c-date' },
    el('span', { class: 'day__wd' }, weekdayShort(day.date)), ' ',
    el('span', { class: 'day__num' }, `${day.date.slice(8)}.`),
    isToday && [' ', el('span', { class: 'day__tag' }, 'heute')]),
  el('td', { class: 'c-plan' },
    day.status !== 'before-start' && day.scheduled && formatRange(day.scheduled)),
  el('td', { class: 'c-entry' }, entryContent(day, isToday, actions)),
  el('td', { class: 'c-num c-break', 'data-label': 'Pause' },
    breakTotal > 0 && `${formatDuration(breakTotal)} `,
    day.autoBreakMin > 0 && el('span', { class: 'auto' }, 'autom.')),
  el('td', { class: 'c-num c-actual', 'data-label': 'Ist' },
    result && formatDuration(day.creditedMin)),
  el('td', { class: 'c-num c-target', 'data-label': 'Soll' },
    day.targetMin > 0 && formatDuration(day.targetMin)),
  el('td', { class: classes('c-num c-balance', result && balanceClass(day.balanceMin)) },
    result && formatBalance(day.balanceMin)),
  el('td', { class: 'c-add' },
    actions && offersMoreTime(day, isToday) && linkButton('+ Zeit',
      `Weitere Zeit am ${formatDayMonth(day.date)} eintragen`, () => actions.addTime(day))));
}

function footer({ month, today, totals }) {
  const thisMonth = monthOf(today);
  return el('tfoot', {},
    // Nothing counts yet in a future month.
    month <= thisMonth && el('tr', { class: 'days__total' },
      el('th', { scope: 'row', colspan: 4 },
        month === thisMonth ? 'Summe bisher' : `Summe ${monthName(month)}`),
      el('td', { class: 'c-num', 'data-label': 'Ist' }, formatDuration(totals.creditedMin)),
      el('td', { class: 'c-num', 'data-label': 'Soll' }, formatDuration(totals.targetMin)),
      el('td', { class: classes('c-num', balanceClass(totals.balanceMin)) },
        formatBalance(totals.balanceMin)),
      el('td')),
    el('tr', { class: 'days__planned' },
      el('th', { scope: 'row', colspan: 5 }, 'Soll für den ganzen Monat'),
      el('td', { class: 'c-num' }, formatDuration(totals.plannedTargetMin)),
      el('td', { colspan: 2 })));
}

export function daysTable(data, actions) {
  return el('table', { class: 'days' },
    el('caption', { class: 'visually-hidden' }, `Arbeitszeiten im ${formatMonth(data.month)}`),
    el('thead', {},
      el('tr', {},
        COLUMNS.map(([className, title]) => columnHeader(title, className)),
        columnHeader(el('span', { class: 'visually-hidden' }, 'Weitere Zeit'), 'c-add'))),
    el('tbody', {}, data.days.map((day) => dayRow(day, data.today, actions))),
    footer(data));
}
