// "Mein Monat", and the month of someone else for Leitung and Träger.
import { api, fetchUser } from '../api.js';
import { currentMonth, formatDate, formatMonth } from '../dates.js';
import { el } from '../dom.js';
import { historyHref, monthHref, teamHref } from '../links.js';
import { monthNav } from '../ui/month-nav.js';
import { bookingActions } from './booking.js';
import { ledger, missingNotice, todayStrip } from './month-summary.js';
import { daysTable } from './month-table.js';
import { timesheet } from './timesheet.js';

function viewingBanner(name, month, readOnly) {
  return el('div', { class: 'viewing' },
    el('p', {},
      el('strong', {}, `Monat von ${name}.`),
      readOnly
        ? ' Nur ansehen und drucken.'
        : ' Änderungen werden mit dem eigenen Namen gespeichert.'),
    el('a', { href: teamHref(month) }, '‹ Zurück zum Team'));
}

function toolbar(actions, history) {
  return el('div', { class: 'toolbar' },
    actions && el('button', { type: 'button', class: 'btn', on: { click: actions.addAbsence } },
      'Urlaub oder Krank eintragen'),
    el('button', {
      type: 'button',
      class: actions ? 'btn' : 'btn btn--primary',
      on: { click: () => window.print() },
    }, 'Drucken'),
    el('a', { class: 'toolbar__end', href: history }, 'Änderungsverlauf'));
}

export async function monthView({ user, userId = user.id, month = currentMonth(), app }) {
  const data = await api.get(`/users/${userId}/month/${month}`);
  const name = data.user.displayName;
  const readOnly = user.role === 'traeger';
  // A Träger has no month of their own, not even under their own id.
  const own = !readOnly && userId === user.id;
  const linkUser = own ? undefined : userId;
  const title = `${own ? 'Mein Monat' : name}, ${formatMonth(month)}`;
  const banner = !own && viewingBanner(name, month, readOnly);
  const head = (balance) => el('div', { class: 'page-head' },
    el('div', {},
      el('p', { class: 'page-head__who' }, name),
      el('h1', {}, formatMonth(month)),
      monthNav(month, (other) => monthHref(linkUser, other))),
    balance);

  if (data.days.every((day) => day.status === 'before-start')) {
    const { startDate } = own ? user : (await fetchUser(userId)).user;
    const verb = startDate > data.today ? 'fängt' : 'hat';
    const rest = startDate > data.today ? 'an' : 'angefangen';
    return {
      title,
      content: [banner, head(), el('p', { class: 'empty' },
        `${name} ${verb} am ${formatDate(startDate)} ${rest}. Davor gibt es keine Zeiten.`)],
    };
  }

  const actions = readOnly ? null : bookingActions({ userId, today: data.today, app });
  return {
    title,
    className: 'sheet no-print',
    content: [
      banner,
      head(ledger(data)),
      own && todayStrip(data.days.find((day) => day.date === data.today), actions),
      missingNotice(data.days),
      toolbar(actions, historyHref(linkUser, month)),
      daysTable(data, actions),
      el('p', { class: 'legend' },
        'autom. = Pause automatisch abgezogen, weil mehr als 6 Stunden.'),
    ],
    print: timesheet(data),
  };
}
