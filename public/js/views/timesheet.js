// The printed "Arbeitszeitnachweis" (A4). Invisible on screen, the only thing on paper.
import {
  addMonths, formatDate, formatDayMonth, formatMonth, formatShort, monthName, monthOf,
} from '../dates.js';
import { classes, columnHeader, el } from '../dom.js';
import {
  formatBalance, formatDays, formatDuration, formatRange,
} from '../format.js';
import { breakMinutes, showsResult, workEntries } from './day.js';

function workText(day) {
  if (day.status === 'before-start') return '';
  const blocks = workEntries(day).map(formatRange).join(', ');
  if (day.status === 'vacation') return 'Urlaub';
  if (day.status === 'sick') return blocks ? `${blocks}, krank` : 'Krank';
  if (day.status === 'holiday') return blocks || 'Feiertag';
  return day.status === 'missing' ? 'fehlt' : blocks;
}

const numberCell = (text) => el('td', { class: 'c-num' }, text);

function row(day) {
  const result = showsResult(day);
  const pause = breakMinutes(day);
  const off = day.weekday > 5 || day.status === 'holiday' || day.status === 'free';
  const remarks = [day.holiday, ...day.entries.map((entry) => entry.note)].filter(Boolean);

  return el('tr', { class: classes(off && 'is-off', day.weekday === 1 && 'is-week-start') },
    el('th', { scope: 'row' }, formatShort(day.date)),
    el('td', {}, workText(day)),
    numberCell(pause > 0 && formatDuration(pause)),
    numberCell(result && formatDuration(day.creditedMin)),
    numberCell(day.targetMin > 0 && formatDuration(day.targetMin)),
    numberCell(result && formatBalance(day.balanceMin)),
    el('td', { class: 'c-note' }, remarks.join(', ')));
}

const total = (label, value, className) => el('div', { class: className },
  el('dt', {}, label), el('dd', {}, value));

function totals({ month, today, days, totals: sums, carryInMin, carryOutMin, vacation }) {
  const scope = month < monthOf(today) ? monthName(month) : 'bisher';
  const count = (status) => days.filter((day) => day.status === status && day.targetMin > 0).length;

  return el('div', { class: 'timesheet__totals' },
    el('dl', {},
      total(`Ist ${scope}`, formatDuration(sums.creditedMin)),
      total(`Soll ${scope}`, formatDuration(sums.targetMin)),
      total(`Saldo ${scope}`, formatBalance(sums.balanceMin)),
      total(`Übertrag aus ${monthName(addMonths(month, -1))}`, formatBalance(carryInMin)),
      total('Neuer Stand', formatBalance(carryOutMin), 'timesheet__result')),
    el('dl', {},
      total(`Urlaubstage im ${monthName(month)}`, count('vacation')),
      total(`Krankheitstage im ${monthName(month)}`, count('sick')),
      total(`Resturlaub ${month.slice(0, 4)} (Stand ${formatDayMonth(today)})`,
        formatDays(vacation.remaining), 'timesheet__result')));
}

export function timesheet(data) {
  const { month, today } = data;
  return el('section', { class: 'timesheet', 'aria-label': 'Arbeitszeitnachweis' },
    el('header', { class: 'timesheet__head' },
      el('div', {}, el('h1', {}, 'Arbeitszeitnachweis'), el('p', {}, 'Kita Sonnenschein')),
      el('dl', { class: 'timesheet__fields' },
        el('dt', {}, 'Name'), el('dd', {}, data.user.displayName),
        el('dt', {}, 'Monat'), el('dd', {}, formatMonth(month)))),
    month >= monthOf(today) && el('p', { class: 'timesheet__open' },
      `Zwischenstand vom ${formatDate(today)}. Der Monat ist noch nicht abgeschlossen.`),
    el('table', {},
      el('thead', {},
        el('tr', {},
          columnHeader('Tag'), columnHeader('Arbeitszeit'), columnHeader('Pause', 'c-num'),
          columnHeader('Ist', 'c-num'), columnHeader('Soll', 'c-num'),
          columnHeader('+/−', 'c-num'), columnHeader('Anmerkung', 'c-note'))),
      el('tbody', {}, data.days.map(row))),
    totals(data),
    el('div', { class: 'timesheet__signatures' },
      el('p', {}, 'Datum, Unterschrift Mitarbeiter/in'),
      el('p', {}, 'Datum, Unterschrift Leitung')),
    el('p', { class: 'timesheet__foot' }, `Ausgedruckt am ${formatDate(today)}`));
}
