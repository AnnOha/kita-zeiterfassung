import { api } from '../api.js';
import { formatDate } from '../dates.js';
import { columnHeader, el } from '../dom.js';
import { formatDays, ROLE_NAMES } from '../format.js';
import { NEW_PERSON_HREF, personHref } from '../links.js';
import { closureSection } from './closure.js';

const COLUMNS = [
  ['Name'], ['Benutzername'], ['Rolle'], ['Urlaub pro Jahr', 'c-num'], ['Beginn', 'c-num'],
];

function personRow(user) {
  const keepsTime = user.role !== 'traeger';
  return el('tr', { class: !user.active && 'is-inactive' },
    el('th', { scope: 'row' },
      user.displayName,
      !user.active && [' ', el('span', { class: 'tag' }, 'deaktiviert')]),
    el('td', { 'data-label': 'Benutzername' }, user.username),
    el('td', { 'data-label': 'Rolle' }, ROLE_NAMES[user.role]),
    el('td', { class: 'c-num', 'data-label': 'Urlaub pro Jahr' },
      keepsTime && formatDays(user.vacationDays)),
    el('td', { class: 'c-num', 'data-label': 'Beginn' },
      keepsTime && formatDate(user.startDate)),
    el('td', { class: 'c-action' },
      el('a', {
        class: 'link-btn',
        href: personHref(user.id),
        'aria-label': `${user.displayName} bearbeiten`,
      }, 'Bearbeiten')));
}

export async function peopleView() {
  const { users } = await api.get('/users');
  // Sorting is stable: the names stay in order, deactivated accounts move to the end.
  const sorted = users.toSorted((a, b) => b.active - a.active);

  return {
    title: 'Personen',
    content: [
      el('div', { class: 'page-head' },
        el('h1', {}, 'Personen'),
        el('a', { class: 'btn btn--primary', href: NEW_PERSON_HREF }, 'Person anlegen')),
      el('table', { class: 'list list--stack' },
        el('caption', { class: 'visually-hidden' }, 'Alle Konten'),
        el('thead', {},
          el('tr', {},
            COLUMNS.map(([title, className]) => columnHeader(title, className)),
            columnHeader(el('span', { class: 'visually-hidden' }, 'Aktion'), 'c-action'))),
        el('tbody', {}, sorted.map(personRow))),
      closureSection(users),
    ],
  };
}
