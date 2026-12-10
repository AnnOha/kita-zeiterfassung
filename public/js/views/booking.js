// Everything that changes the entries of a month: quick entry, dialogs and deleting.
import { api } from '../api.js';
import { formatLong, formatShort, formatWeekdayDate } from '../dates.js';
import { el } from '../dom.js';
import { ABSENCE_NAMES, formatRange } from '../format.js';
import { cancelButton, confirmDialog, openDialog } from '../ui/dialog.js';
import {
  field, fieldByMessage, formError, handleSubmit, noteInput, runInForm, submitButton,
} from '../ui/forms.js';
import { runAction, showStatus } from '../ui/status.js';
import { reportAbsences } from './booking-result.js';
import { workEntries } from './day.js';

// Days for which "Wie geplant" is on its way: the button exists in the strip and in the row.
const pending = new Set();

const confirmDelete = (title, what) => confirmDialog({
  title,
  body: [
    el('p', {}, el('strong', {}, what)),
    el('p', {}, 'Die Änderung bleibt im Änderungsverlauf sichtbar.'),
  ],
  confirmLabel: 'Löschen',
  danger: true,
});

// Without entry a new one is created.
function openTimeDialog({ userId, day, entry, reload }) {
  // The fixed hours are only a good suggestion for the first block of a day.
  const suggestion = entry ?? (workEntries(day).length === 0 ? day.scheduled : null);
  const error = formError();
  const timeInput = (value) => el('input', { type: 'time', required: true, value });
  const start = timeInput(suggestion?.start);
  const end = timeInput(suggestion?.end);
  const pause = el('input', {
    type: 'number', min: 0, step: 1, inputmode: 'numeric', value: entry?.breakMin ?? 0,
  });
  const note = noteInput(entry?.note);

  const finish = async (message) => {
    dialog.close();
    showStatus(message);
    await reload(day.date);
  };

  async function remove() {
    const what = `${formatWeekdayDate(entry.date)}, ${formatRange(entry)}`;
    if (!await confirmDelete('Zeit löschen?', what)) return;
    await api.delete(`/entries/${entry.id}`);
    await finish('Gelöscht.');
  }

  const { dialog, form } = openDialog({
    title: entry ? 'Zeit ändern' : 'Zeit eintragen',
    date: formatLong(day.date),
    body: [
      error,
      el('div', { class: 'field-row' }, field('Von', start), field('Bis', end)),
      field('Pause in Minuten', pause, {
        short: true, hint: 'Bei mehr als 6 Stunden werden 30 Minuten von selbst abgezogen.',
      }),
      field('Notiz (freiwillig)', note),
    ],
    actions: [
      submitButton('Speichern'),
      cancelButton(),
      entry && el('button', {
        type: 'button',
        class: 'link-btn link-btn--danger dialog__delete',
        on: { click: (event) => runInForm(form, error, event.currentTarget, remove) },
      }, 'Eintrag löschen'),
    ],
  });

  handleSubmit(form, error, async () => {
    const values = {
      date: entry?.date ?? day.date,
      start: start.value,
      end: end.value,
      breakMin: Number(pause.value),
      note: note.value,
    };
    if (entry) await api.put(`/entries/${entry.id}`, values);
    else await api.post(`/users/${userId}/entries`, values);
    await finish('Gespeichert.');
  }, fieldByMessage([/^Beginn/, start], [/Ende|überschneidet/, end], [/^Pause/, pause],
    [/Notiz/, note]));
}

function openAbsenceDialog({ userId, today, reload }) {
  const error = formError();
  const radio = (value, checked) => el('label', {},
    el('input', { type: 'radio', name: 'type', value, checked }), ` ${ABSENCE_NAMES[value]}`);
  const dateInput = () => el('input', { type: 'date', required: true, value: today });
  const from = dateInput();
  const to = dateInput();
  const note = noteInput();

  // "Bis" follows "Von" until it has been chosen by hand.
  let endChosen = false;
  to.addEventListener('input', () => { endChosen = true; });
  from.addEventListener('input', () => {
    if (!endChosen || to.value < from.value) to.value = from.value;
  });

  const { dialog, form } = openDialog({
    title: 'Urlaub oder Krank eintragen',
    body: [
      error,
      el('fieldset', { class: 'choice' },
        el('legend', {}, 'Was?'),
        el('div', { class: 'choice__options' }, radio('vacation', true), radio('sick'))),
      el('div', { class: 'field-row' }, field('Von', from), field('Bis', to)),
      field('Notiz (freiwillig)', note),
      el('p', { class: 'hint' },
        'Nur Arbeitstage werden eingetragen. Wochenenden, freie Tage und Feiertage bleiben leer.'),
    ],
    actions: [submitButton('Eintragen'), cancelButton()],
  });

  handleSubmit(form, error, async () => {
    const type = form.elements.type.value;
    const result = await api.post(`/users/${userId}/absences`,
      { type, from: from.value, to: to.value, note: note.value });
    dialog.close();
    await reload(from.value);
    reportAbsences(type, result);
  }, fieldByMessage([/^Von/, from], [/^Bis|Zeitraum/, to], [/Notiz/, note]));
}

export function bookingActions({ userId, today, app }) {
  const reload = (date) => app.refresh(`#d-${date}`);

  async function asPlanned(button, day) {
    const key = `${userId}/${day.date}`;
    if (pending.has(key)) return;
    pending.add(key);
    await runAction(button, async () => {
      const { entry } = await api.post(`/users/${userId}/entries`,
        { date: day.date, ...day.scheduled, breakMin: 0, note: '' });
      showStatus(`${formatShort(day.date)} eingetragen: ${formatRange(entry)}`, {
        label: 'Rückgängig',
        run: async () => {
          await api.delete(`/entries/${entry.id}`);
          showStatus('Gelöscht.');
          await reload(day.date);
        },
      });
      await reload(day.date);
    });
    pending.delete(key);
  }

  async function removeAbsence(button, entry) {
    const title = `${ABSENCE_NAMES[entry.type]} löschen?`;
    if (!await confirmDelete(title, formatWeekdayDate(entry.date))) return;
    await runAction(button, async () => {
      await api.delete(`/entries/${entry.id}`);
      showStatus('Gelöscht.');
      await reload(entry.date);
    });
  }

  return {
    asPlanned,
    removeAbsence,
    addTime: (day) => openTimeDialog({ userId, day, reload }),
    editEntry: (day, entry) => openTimeDialog({ userId, day, entry, reload }),
    addAbsence: () => openAbsenceDialog({ userId, today, reload }),
  };
}
