import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import {
  addMonths, formatDate, monthOf, today,
} from '../../lib/date.js';
import { describeWeek, formatNumericDate } from '../../lib/format.js';
import ConfirmSheet from '../../ui/ConfirmSheet.jsx';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import { IconInfo } from '../../ui/icons.jsx';
import WeekEditor from './WeekEditor.jsx';

// The saved rule that starts later; until then the one valid today stays.
function Upcoming({ schedule }) {
  return (
    <div className="upcoming">
      <IconInfo />
      <p>
        {`Gilt erst ab ${formatDate(schedule.upcoming.validFrom, 'long')}. `}
        {`Bis dahin bleiben die jetzigen Zeiten: ${describeWeek(schedule.days)}.`}
      </p>
    </div>
  );
}

// Every saved rule, oldest first. A rule that has not started yet can be deleted, except the first.
function RuleList({ schedule, onDelete }) {
  const now = today();
  return (
    <section className="section" aria-labelledby="rules-section">
      <h2 className="section__title" id="rules-section">Bisherige und künftige Regelungen</h2>
      <ul className="group">
        {schedule.rules.map((rule, index) => (
          <li key={rule.validFrom}>
            <div className="row">
              <span className="row__text">
                <span className="row__title">
                  {`ab ${formatNumericDate(rule.validFrom)}`}
                  {rule.validFrom === schedule.validFrom && <>{' '}<span className="tag">gilt jetzt</span></>}
                </span>
                <span className="row__sub">{describeWeek(rule.days)}</span>
              </span>
              {index > 0 && rule.validFrom > now && (
                <button
                  type="button"
                  className="btn btn--small btn--plain btn--danger"
                  aria-label={`Regelung ab ${formatNumericDate(rule.validFrom)} löschen`}
                  onClick={() => onDelete(rule)}
                >
                  Löschen
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The fixed hours apply from a date, so they are saved on their own (PUT schedule).
// schedule: the answer of GET schedule. The editor starts with the upcoming rule if one is saved.
// A rule that already exists for "Gilt ab" is only replaced after asking (409 without replace).
export default function ScheduleForm({ userId, schedule, onSaved }) {
  const [days, setDays] = useState((schedule.upcoming ?? schedule).days);
  const [validFrom, setValidFrom] = useState(
    schedule.upcoming?.validFrom ?? `${addMonths(monthOf(today()), 1)}-01`,
  );
  const [replacing, setReplacing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const save = useMutation(async (replace = false) => {
    try {
      await api.put(`/users/${userId}/schedule`, replace ? { validFrom, days, replace } : { validFrom, days });
    } catch (error) {
      const existing = schedule.rules.find((rule) => rule.validFrom === validFrom);
      if (replace || error.status !== 409 || error.field !== 'validFrom' || !existing) throw error;
      setReplacing(existing);
      return;
    }
    setReplacing(null);
    onSaved();
  });

  const remove = useMutation(async (rule) => {
    await api.del(`/users/${userId}/schedule/${rule.validFrom}`);
    setDeleting(null);
    onSaved();
  });

  return (
    <div className="stack">
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          save.run();
        }}
      >
        <FormError message={!replacing && save.error && errorMessage(save.error)} />
        <WeekEditor days={days} onChange={setDays} error={save.error} />
        <section className="section">
          <div className="fields">
            <FieldRow label="Gilt ab" id="schedule-validFrom">
              <input
                className="input input--date"
                id="schedule-validFrom"
                type="date"
                aria-invalid={save.error?.field === 'validFrom' || undefined}
                value={validFrom}
                onChange={(event) => setValidFrom(event.target.value)}
              />
            </FieldRow>
          </div>
          <p className="fields__footer">Frühere Monate bleiben, wie sie sind.</p>
        </section>
        {schedule.upcoming && <Upcoming schedule={schedule} />}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary btn--large" aria-busy={save.pending || undefined}>
            Arbeitszeiten speichern
          </button>
        </div>
      </form>
      <FormError message={!deleting && remove.error && errorMessage(remove.error)} />
      <RuleList schedule={schedule} onDelete={setDeleting} />
      {replacing && (
        <ConfirmSheet
          title="Regelung ersetzen?"
          confirmLabel="Ersetzen"
          busy={save.pending}
          onConfirm={() => save.run(true)}
          onCancel={() => setReplacing(null)}
        >
          <FormError message={save.error && errorMessage(save.error)} />
          <p>
            <strong>{`Ab ${formatDate(validFrom, 'long')}`}</strong>
            {` gelten schon diese Zeiten: ${describeWeek(replacing.days)}.`}
          </p>
          <p>Die neuen Zeiten treten an ihre Stelle. Die Änderung bleibt im Änderungsverlauf sichtbar.</p>
        </ConfirmSheet>
      )}
      {deleting && (
        <ConfirmSheet
          title="Regelung löschen?"
          confirmLabel="Löschen"
          danger
          busy={remove.pending}
          onConfirm={() => remove.run(deleting)}
          onCancel={() => setDeleting(null)}
        >
          <FormError message={remove.error && errorMessage(remove.error)} />
          <p><strong>{`Ab ${formatDate(deleting.validFrom, 'long')}: ${describeWeek(deleting.days)}`}</strong></p>
          <p>Bis zur nächsten Regelung gelten dann die Zeiten davor.</p>
        </ConfirmSheet>
      )}
    </div>
  );
}
