import { api, fetchUser } from '../api.js';
import { formatMonth, formatShort, formatTimestamp } from '../dates.js';
import { classes, columnHeader, el } from '../dom.js';
import { ABSENCE_NAMES } from '../format.js';
import { historyHref, monthHref } from '../links.js';
import { monthNav } from '../ui/month-nav.js';

const ACTION_NAMES = { create: 'neu eingetragen', update: 'geändert', delete: 'gelöscht' };
const COLUMNS = ['Geändert am', 'Von wem', 'Für den Tag', 'Was', 'Vorher', 'Nachher'];

// One side of a change. Parts that differ from the other side are highlighted.
function describe(entry, other) {
  const differs = (key) => Boolean(other) && entry[key] !== other[key];
  const mark = (key, text) => (differs(key) ? el('strong', { class: 'changed' }, text) : text);
  const parts = differs('date') ? [mark('date', formatShort(entry.date)), ' '] : [];

  if (entry.type === 'work') {
    parts.push(mark('start', entry.start), '–', mark('end', entry.end));
    if (entry.breakMin > 0 || differs('breakMin')) {
      parts.push(', ', mark('breakMin', `Pause ${entry.breakMin} Min.`));
    }
  } else {
    parts.push(ABSENCE_NAMES[entry.type]);
  }
  if (entry.note) parts.push(el('span', { class: 'history__note' }, mark('note', entry.note)));
  return parts;
}

const stateCell = (label, entry, other) => el('td', {
  class: classes('c-state c-wide', !entry && 'is-none'), 'data-label': label,
}, entry ? describe(entry, other) : el('span', { class: 'muted' }, '–'));

const changeRow = ({ at, actorName, action, date, before, after }) => el('tr', {},
  el('th', { scope: 'row', class: 'c-when' }, formatTimestamp(at)),
  el('td', {}, actorName),
  el('td', { class: 'c-day', 'data-label': 'für' }, formatShort(date)),
  el('td', { class: action === 'delete' && 'history__action--delete' }, ACTION_NAMES[action]),
  stateCell('Vorher', before, after),
  stateCell('Nachher', after, before));

function changeTable(changes, month) {
  return el('table', { class: 'list list--stack history' },
    el('caption', { class: 'visually-hidden' },
      `Alle Änderungen an Einträgen im ${formatMonth(month)}, neueste zuerst`),
    el('thead', {},
      el('tr', {}, COLUMNS.map((title) => columnHeader(title)))),
    el('tbody', {}, changes.map(changeRow)));
}

export async function historyView({ user, userId = user.id, month }) {
  const own = user.role !== 'traeger' && userId === user.id;
  const [{ changes }, name] = await Promise.all([
    api.get(`/users/${userId}/history?month=${month}`),
    own ? user.displayName : fetchUser(userId).then((found) => found.user.displayName),
  ]);
  const linkUser = own ? undefined : userId;

  return {
    title: `Änderungsverlauf ${formatMonth(month)}`,
    content: [
      el('p', { class: 'backlink' },
        el('a', { href: monthHref(linkUser, month) }, '‹ Zurück zum Monat')),
      el('div', { class: 'page-head' },
        el('div', {},
          el('p', { class: 'page-head__who' }, name),
          el('h1', {}, `Änderungen im ${formatMonth(month)}`),
          monthNav(month, (other) => historyHref(linkUser, other)))),
      changes.length > 0
        ? changeTable(changes, month)
        : el('p', { class: 'empty' }, `Im ${formatMonth(month)} wurde noch nichts geändert.`),
    ],
  };
}
