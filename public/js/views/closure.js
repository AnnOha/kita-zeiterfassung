// "Sommerschließzeit": vacation for all active staff at once.
import { api } from '../api.js';
import { formatPeriod } from '../dates.js';
import { el } from '../dom.js';
import { plural } from '../format.js';
import { confirmDialog } from '../ui/dialog.js';
import {
  field, fieldByMessage, formError, handleSubmit, noteInput,
} from '../ui/forms.js';
import { reportAbsences } from './booking-result.js';

export function closureSection(users) {
  const staff = users.filter((user) => user.active && user.role !== 'traeger').length;
  const names = new Map(users.map((user) => [user.id, user.displayName]));
  const error = formError();
  const from = el('input', { type: 'date', required: true });
  const to = el('input', { type: 'date', required: true });
  const note = noteInput('Sommerschließzeit');
  from.addEventListener('input', () => { to.min = from.value; });

  const form = el('form', { class: 'form' },
    el('p', {},
      'Trägt für alle aktiven Personen Urlaub ein. '
      + 'Wochenenden, freie Tage und Feiertage bleiben leer.'),
    error,
    el('div', { class: 'field-row' }, field('Von', from), field('Bis', to)),
    field('Notiz', note),
    el('button', { type: 'submit', class: 'btn' }, 'Für alle eintragen'));

  handleSubmit(form, error, async () => {
    const confirmed = await confirmDialog({
      title: 'Für alle Urlaub eintragen?',
      body: [
        el('p', {},
          el('strong', {}, formatPeriod(from.value, to.value)),
          `, für ${plural(staff, 'Person', 'Personen')}.`),
        el('p', {}, 'Zurücknehmen geht nur einzeln, Tag für Tag.'),
      ],
      confirmLabel: 'Für alle eintragen',
    });
    if (!confirmed) return;
    const result = await api.post('/closures',
      { from: from.value, to: to.value, note: note.value });
    // Empty again, so that the same period is not sent twice by accident.
    form.reset();
    reportAbsences('vacation', result, (day) => `${names.get(day.userId)}, `);
  }, fieldByMessage([/^Von/, from], [/^Bis|Zeitraum/, to], [/Notiz/, note]));

  return el('section', { class: 'section', 'aria-labelledby': 'closure-title' },
    el('h2', { id: 'closure-title' }, 'Sommerschließzeit'),
    form);
}
