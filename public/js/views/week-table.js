// The editor for the fixed hours, Monday to Sunday.
import { WEEKDAY_NAMES } from '../dates.js';
import { columnHeader, el } from '../dom.js';
import { formatDuration, targetMinutes } from '../format.js';

// days: [ScheduleDay]. onChange receives the number of working days.
export function weekTable(days, onChange) {
  const rows = WEEKDAY_NAMES.map((name, index) => {
    const day = days.find((candidate) => candidate.weekday === index + 1);
    const timeInput = (label, value) => el('input', {
      type: 'time', 'aria-label': `${name} ${label}`, value,
    });
    return {
      weekday: index + 1,
      name,
      from: timeInput('von', day?.start),
      to: timeInput('bis', day?.end),
      target: el('td', { class: 'c-num' }),
    };
  });
  const weekTotal = el('td', { class: 'c-num' });
  const isEmpty = ({ from, to }) => !from.value && !to.value;

  function update() {
    let total = 0;
    let workDays = 0;
    for (const row of rows) {
      const minutes = targetMinutes(row.from.value, row.to.value);
      if (isEmpty(row)) {
        row.target.replaceChildren(el('span', { class: 'muted' }, 'frei'));
      } else {
        row.target.textContent = minutes === null ? '–' : formatDuration(minutes);
      }
      if (minutes !== null) {
        total += minutes;
        workDays += 1;
      }
    }
    weekTotal.textContent = formatDuration(total);
    onChange(workDays);
  }

  function copyMonday() {
    const [monday, ...others] = rows.slice(0, 5);
    for (const row of others) {
      row.from.value = monday.from.value;
      row.to.value = monday.to.value;
    }
    update();
  }

  const table = el('table', { class: 'week', on: { input: update } },
    el('caption', { class: 'visually-hidden' }, 'Feste Zeiten je Wochentag'),
    el('thead', {},
      el('tr', {},
        columnHeader('Tag'), columnHeader('Von'), columnHeader('Bis'),
        columnHeader('Soll', 'c-num'))),
    el('tbody', {}, rows.map(({ name, from, to, target }) => el('tr', {},
      el('th', { scope: 'row' }, el('abbr', { title: name }, name.slice(0, 2))),
      el('td', {}, from),
      el('td', {}, to),
      target))),
    el('tfoot', {},
      el('tr', {}, el('th', { scope: 'row', colspan: 3 }, 'Wochensoll'), weekTotal)));
  const copy = el('p', {},
    el('button', { type: 'button', class: 'link-btn', on: { click: copyMonday } },
      'Montag für Dienstag bis Freitag übernehmen'));

  update();

  return {
    nodes: [table, copy],
    // Always all seven days; days off are null.
    read: () => rows.map(({ weekday, from, to }) => (
      { weekday, start: from.value || null, end: to.value || null }
    )),
    // The input the server's message about times is about.
    fieldFor(error) {
      if (!/Beginn|Ende/.test(error.message)) return undefined;
      const wrong = rows.find((row) => (
        !isEmpty(row) && targetMinutes(row.from.value, row.to.value) === null
      ));
      return wrong && (wrong.from.value ? wrong.to : wrong.from);
    },
  };
}
