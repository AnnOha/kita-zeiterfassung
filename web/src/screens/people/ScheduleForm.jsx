import { useState } from 'react';
import { useMutation } from '../../app/hooks.js';
import { api, errorMessage } from '../../lib/api.js';
import {
  addMonths, formatDate, monthOf, today,
} from '../../lib/date.js';
import FieldRow from '../../ui/FieldRow.jsx';
import FormError from '../../ui/FormError.jsx';
import { IconInfo } from '../../ui/icons.jsx';
import { describeWeek } from './hours.js';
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

// The fixed hours apply from a date, so they are saved on their own (PUT schedule).
// schedule: the answer of GET schedule. The editor starts with the upcoming rule if one is saved.
export default function ScheduleForm({ userId, schedule, onSaved }) {
  const [days, setDays] = useState((schedule.upcoming ?? schedule).days);
  const [validFrom, setValidFrom] = useState(
    schedule.upcoming?.validFrom ?? `${addMonths(monthOf(today()), 1)}-01`,
  );

  const save = useMutation(async () => {
    await api.put(`/users/${userId}/schedule`, { validFrom, days });
    onSaved();
  });

  return (
    // The whole form is the region "Feste Arbeitszeiten": the date and the save button belong to it.
    <form
      className="stack"
      aria-labelledby="week-section"
      onSubmit={(event) => {
        event.preventDefault();
        save.run();
      }}
    >
      <FormError message={save.error && errorMessage(save.error)} />
      <WeekEditor
        days={days}
        onChange={setDays}
        showProblems={save.error?.field === 'days'}
        region={false}
      />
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
  );
}
