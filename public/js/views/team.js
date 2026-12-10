import { api } from '../api.js';
import {
  currentMonth, formatDate, formatMonth, localDate, monthName,
} from '../dates.js';
import { classes, columnHeader, el } from '../dom.js';
import {
  balanceClass, formatBalance, formatDays, formatDuration,
} from '../format.js';
import { monthHref, teamHref } from '../links.js';
import { monthNav } from '../ui/month-nav.js';

const numberCell = (label, content, className) => el('td', {
  class: classes('c-num', className), 'data-label': label,
}, content);

const balanceCell = (label, minutes) => (
  numberCell(label, formatBalance(minutes), balanceClass(minutes))
);

function personRow(row, month, ownId) {
  const href = monthHref(row.userId === ownId ? undefined : row.userId, month);
  return el('tr', {},
    el('th', { scope: 'row' }, el('a', { href }, row.displayName)),
    numberCell('Ist', formatDuration(row.creditedMin)),
    numberCell('Soll', formatDuration(row.targetMin)),
    balanceCell(monthName(month), row.balanceMin),
    balanceCell('Stand', row.carryOutMin),
    numberCell('Resturlaub', formatDays(row.vacationRemaining)),
    numberCell('Fehlt', row.missingDays > 0
      ? el('span', { class: 'flag' }, formatDays(row.missingDays))
      : el('span', { class: 'muted' }, 'nichts')));
}

function teamTable(rows, month, ownId) {
  const titles = [
    'Ist', 'Soll', `${monthName(month)} +/−`, 'Stand gesamt', 'Resturlaub', 'Fehlt',
  ];
  return el('table', { class: 'list list--stack' },
    el('caption', { class: 'visually-hidden' },
      `Stunden und Resturlaub je Person im ${formatMonth(month)}`),
    el('thead', {},
      el('tr', {},
        columnHeader('Name'),
        titles.map((title) => columnHeader(title, 'c-num')))),
    el('tbody', {}, rows.map((row) => personRow(row, month, ownId))));
}

export async function teamView({ user, month = currentMonth() }) {
  const { rows } = await api.get(`/overview?month=${month}`);
  const title = `Team, ${formatMonth(month)}`;

  return {
    title,
    content: [
      el('p', { class: 'print-only' }, `Kita Sonnenschein, Stand ${formatDate(localDate())}`),
      el('div', { class: 'page-head' },
        el('div', {},
          el('h1', {}, title),
          month === currentMonth() && el('p', { class: 'page-head__note' },
            'Heute zählt erst mit Eintrag. Fehlende Tage zählen als Minus.'),
          monthNav(month, teamHref)),
        el('button', { type: 'button', class: 'btn', on: { click: () => window.print() } },
          'Drucken')),
      rows.length > 0
        ? teamTable(rows, month, user.id)
        : el('p', { class: 'empty' }, 'Noch keine Personen angelegt.'),
    ],
  };
}
