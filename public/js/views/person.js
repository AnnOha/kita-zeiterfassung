// "Neue Person" and editing an existing one (Leitung only).
import { api, fetchUser } from '../api.js';
import { addMonths, currentMonth, localDate } from '../dates.js';
import { el } from '../dom.js';
import { PEOPLE_HREF } from '../links.js';
import { confirmDialog } from '../ui/dialog.js';
import {
  field, formError, handleSubmit, submitButton,
} from '../ui/forms.js';
import { showStatus } from '../ui/status.js';
import { accountFields, formSection } from './person-fields.js';
import { weekTable } from './week-table.js';

const WEEK_TITLE = 'Feste Arbeitszeiten';
const WEEK_HINT = 'Leer = freier Tag. Bei mehr als 6 Stunden gehen 30 Minuten Pause ab.';

// Suggested hours for a new person, as in the design.
const DEFAULT_WEEK = [1, 2, 3, 4, 5]
  .map((weekday) => ({ weekday, start: '08:00', end: weekday === 5 ? '14:00' : '16:00' }));
const NO_HOURS = [1, 2, 3, 4, 5, 6, 7]
  .map((weekday) => ({ weekday, start: null, end: null }));

const backLink = () => el('p', { class: 'backlink' },
  el('a', { href: PEOPLE_HREF }, '‹ Alle Personen'));

function newPersonPage() {
  const fields = accountFields();
  const week = weekTable(DEFAULT_WEEK, fields.suggestVacation);
  const weekSection = formSection(WEEK_TITLE, week.nodes, WEEK_HINT);
  const error = formError();
  const form = el('form', {},
    fields.personSection,
    fields.balanceSection,
    weekSection,
    el('div', { class: 'form-section' },
      el('div'),
      el('div', { class: 'form-section__body' },
        error,
        el('div', { class: 'form-actions' },
          submitButton('Person anlegen'),
          el('a', { class: 'btn', href: PEOPLE_HREF }, 'Abbrechen')))));

  fields.role.addEventListener('change', () => {
    fields.showBalance();
    weekSection.hidden = !fields.keepsTime();
  });

  handleSubmit(form, error, async () => {
    const account = fields.read();
    // The server wants a time account for everyone; a Träger gets an empty one.
    await api.post('/users', fields.keepsTime()
      ? { ...account, days: week.read() }
      : {
        ...account, startDate: localDate(), openingBalanceMin: 0, vacationDays: 0, days: NO_HOURS,
      });
    location.hash = PEOPLE_HREF;
    showStatus('Gespeichert.');
  }, (failure) => fields.fieldFor(failure) ?? week.fieldFor(failure));

  return {
    title: 'Neue Person',
    content: [backLink(), el('div', { class: 'page-head' }, el('h1', {}, 'Neue Person')), form],
  };
}

// "Konto deaktivieren" or "Konto aktivieren". getPerson returns the account as last saved.
function activationSection(getPerson, { isLastLeitung, onChanged }) {
  const { active } = getPerson();
  const title = active ? 'Konto deaktivieren' : 'Konto aktivieren';
  if (isLastLeitung) {
    return formSection(title,
      el('p', {}, 'Die letzte aktive Leitung kann nicht deaktiviert werden.'));
  }

  const error = formError();
  const form = el('form', {},
    el('p', {}, active
      ? 'Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert.'
      : 'Anmelden geht zur Zeit nicht. Alle Zeiten sind gespeichert.'),
    error,
    el('button', { type: 'submit', class: 'btn' }, active ? 'Deaktivieren' : 'Wieder aktivieren'));

  handleSubmit(form, error, async () => {
    const { id, displayName } = getPerson();
    const confirmed = !active || await confirmDialog({
      title: `${displayName} deaktivieren?`,
      body: el('p', {}, 'Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert. '
        + 'Das Konto lässt sich wieder aktivieren.'),
      confirmLabel: 'Deaktivieren',
      danger: true,
    });
    if (!confirmed) return;
    const { user } = await api.patch(`/users/${id}`, { active: !active });
    onChanged(user);
  });
  return formSection(title, form);
}

async function editPersonPage(userId, me, app) {
  const [{ user: loaded, users }, schedule] = await Promise.all([
    fetchUser(userId),
    api.get(`/users/${userId}/schedule`),
  ]);
  let person = loaded;
  const isLastLeitung = person.role === 'leitung' && person.active
    && users.filter((user) => user.role === 'leitung' && user.active).length === 1;

  const heading = el('h1', {}, person.displayName);
  const fields = accountFields(person, { lockRole: isLastLeitung });
  const accountError = formError();
  const accountActions = el('div', {},
    accountError, el('div', { class: 'form-actions' }, submitButton('Speichern')));
  const accountForm = el('form', {}, fields.personSection, fields.balanceSection);

  // The hours are saved on their own, because they apply from a date.
  const week = weekTable(schedule.days, fields.suggestVacation);
  const validFrom = el('input', {
    type: 'date', required: true, value: `${addMonths(currentMonth(), 1)}-01`,
  });
  const weekError = formError();
  const weekForm = el('form', {}, formSection(WEEK_TITLE, [
    week.nodes,
    field('Gilt ab', validFrom, { short: true, hint: 'Frühere Monate bleiben, wie sie sind.' }),
    weekError,
    el('div', { class: 'form-actions' }, submitButton('Arbeitszeiten speichern')),
  ], WEEK_HINT));

  function showRole() {
    fields.showBalance();
    weekForm.hidden = !fields.keepsTime();
    // "Speichern" moves up when the section it usually sits in is hidden.
    const section = fields.keepsTime() ? fields.balanceSection : fields.personSection;
    section.querySelector('.form-section__body').append(accountActions);
  }
  fields.role.addEventListener('change', showRole);
  showRole();

  handleSubmit(accountForm, accountError, async () => {
    const { user } = await api.patch(`/users/${userId}`, fields.read());
    person = user;
    heading.textContent = user.displayName;
    fields.clearPassword();
    showStatus('Gespeichert.');
    if (user.id === me.id) app.userChanged(user);
  }, fields.fieldFor);

  handleSubmit(weekForm, weekError, async () => {
    await api.put(`/users/${userId}/schedule`, { validFrom: validFrom.value, days: week.read() });
    showStatus('Gespeichert.');
  }, (failure) => (/^Gültig ab/.test(failure.message) ? validFrom : week.fieldFor(failure)));

  let activation;
  const options = {
    isLastLeitung,
    onChanged(updated) {
      if (updated.id === me.id && !updated.active) {
        app.endSession('Das eigene Konto ist jetzt deaktiviert.');
        return;
      }
      person = updated;
      const next = activationSection(() => person, options);
      activation.replaceWith(next);
      activation = next;
      next.querySelector('button').focus();
      showStatus('Gespeichert.');
    },
  };
  activation = activationSection(() => person, options);

  return {
    title: person.displayName,
    content: [
      backLink(), el('div', { class: 'page-head' }, heading), accountForm, weekForm, activation,
    ],
  };
}

export function personView({ userId, user, app }) {
  return userId === undefined ? newPersonPage() : editPersonPage(userId, user, app);
}
