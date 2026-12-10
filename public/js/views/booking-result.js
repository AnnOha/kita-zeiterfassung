// Feedback after booking vacation or sick days (single person or summer closure).
import { formatShort } from '../dates.js';
import { el } from '../dom.js';
import { formatDays, plural } from '../format.js';
import { openDialog } from '../ui/dialog.js';
import { submitButton } from '../ui/forms.js';
import { showStatus } from '../ui/status.js';

const summary = (type, count) => (type === 'sick'
  ? `${plural(count, 'Krankheitstag', 'Krankheitstage')} eingetragen`
  : `${formatDays(count)} Urlaub eingetragen`);

// result: the server's { created, skipped }. describe turns a skipped day into a line of text.
export function reportAbsences(type, { created, skipped }, describe = () => '') {
  if (skipped.length > 0) {
    openDialog({
      title: summary(type, created),
      method: 'dialog',
      body: [
        el('p', {}, 'Nicht eingetragen:'),
        el('ul', {}, skipped.map((day) => el('li', {},
          describe(day), `${formatShort(day.date)}: ${day.reason}`))),
      ],
      actions: submitButton('Schließen'),
    });
  } else if (created > 0) {
    showStatus(`${summary(type, created)}.`);
  } else {
    showStatus('In diesem Zeitraum liegt kein Arbeitstag.');
  }
}
