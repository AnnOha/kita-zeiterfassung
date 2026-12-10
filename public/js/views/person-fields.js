// The sections "Person" and "Stundenkonto und Urlaub", for creating and for editing.
import { el, uniqueId } from '../dom.js';
import { UserError } from '../errors.js';
import { parseBalance, plural, toBalanceInput } from '../format.js';
import { field, fieldByMessage } from '../ui/forms.js';

const ROLE_OPTIONS = [
  ['mitarbeiter', 'Mitarbeiter/in: nur eigene Zeiten'],
  ['leitung', 'Leitung: alles, auch Personen verwalten'],
  ['traeger', 'Träger: nur ansehen und drucken'],
];

export function formSection(title, body, hint) {
  const id = uniqueId('section');
  return el('section', { class: 'form-section', 'aria-labelledby': id },
    el('div', { class: 'form-section__head' },
      el('h2', { id }, title),
      hint && el('p', { class: 'hint' }, hint)),
    el('div', { class: 'form-section__body' }, body));
}

// person is undefined for a new account.
export function accountFields(person, { lockRole = false } = {}) {
  const isNew = !person;
  const name = el('input', {
    required: true, maxlength: 80, autocomplete: 'off', value: person?.displayName,
  });
  const username = el('input', {
    required: true, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false',
    value: person?.username,
  });
  const role = el('select', { disabled: lockRole }, ROLE_OPTIONS.map(([value, text]) => (
    el('option', { value, selected: value === (person?.role ?? 'mitarbeiter') }, text)
  )));
  // Visible on purpose: the Leitung hands it over in person.
  const password = el('input', {
    type: 'text', autocomplete: 'off', minlength: 10, required: isNew,
  });
  const startDate = el('input', { type: 'date', required: true, value: person?.startDate });
  const opening = el('input', {
    class: 'figures', value: toBalanceInput(person?.openingBalanceMin ?? 0),
  });
  const vacation = el('input', {
    type: 'number', min: 0, max: 366, step: 1, required: true,
    value: person?.vacationDays ?? 30,
  });
  const suggestion = document.createTextNode('');
  let vacationTyped = false;
  vacation.addEventListener('input', () => { vacationTyped = true; });

  const personSection = formSection('Person', [
    field('Vor- und Nachname', name),
    field('Benutzername', username, { hint: 'Damit wird angemeldet, zum Beispiel c.vogt.' }),
    field('Rolle', role, { hint: lockRole && 'Die letzte aktive Leitung bleibt Leitung.' }),
    field(isNew ? 'Startpasswort' : 'Neues Passwort', password, {
      hint: isNew
        ? 'Mindestens 10 Zeichen. Bitte persönlich weitergeben.'
        : 'Leer lassen, wenn das Passwort bleibt. Mindestens 10 Zeichen.',
    }),
  ]);
  const balanceSection = formSection('Stundenkonto und Urlaub', [
    field('Beginn', startDate, { short: true, hint: 'Ab diesem Tag wird gerechnet.' }),
    field('Stundenstand bei Beginn', opening, {
      short: true, hint: 'Übertrag vom Papierzettel, zum Beispiel 3:15 oder -2:00.',
    }),
    field('Urlaubstage pro Jahr', vacation, { short: true, hint: suggestion }),
  ]);

  const keepsTime = () => role.value !== 'traeger';

  return {
    personSection,
    balanceSection,
    role,
    keepsTime,
    // A Träger has no time account; disabled inputs are also not checked by the browser.
    showBalance() {
      balanceSection.hidden = !keepsTime();
      for (const input of [startDate, opening, vacation]) input.disabled = !keepsTime();
    },
    suggestVacation(workDays) {
      const days = Math.round((30 * workDays) / 5);
      suggestion.textContent = `Vorschlag bei ${
        plural(workDays, 'Arbeitstag', 'Arbeitstagen')}: ${days}`;
      if (isNew && !vacationTyped) vacation.value = days;
    },
    clearPassword() {
      password.value = '';
    },
    // The body for POST and PATCH.
    read() {
      const account = { displayName: name.value, username: username.value, role: role.value };
      if (password.value) account.password = password.value;
      if (!keepsTime()) return account;
      const openingBalanceMin = parseBalance(opening.value);
      if (openingBalanceMin === null) {
        throw new UserError(
          'Den Stundenstand bitte als Stunden:Minuten angeben, zum Beispiel 3:15 oder -2:00.',
          { input: opening },
        );
      }
      return {
        ...account,
        startDate: startDate.value,
        openingBalanceMin,
        vacationDays: Number(vacation.value),
      };
    },
    fieldFor: fieldByMessage([/Benutzername/, username], [/^Name/, name],
      [/Passwort/, password], [/^Rolle|Leitung/, role], [/^Urlaubstage/, vacation],
      [/^Startdatum/, startDate], [/^Anfangsstand/, opening]),
  };
}
