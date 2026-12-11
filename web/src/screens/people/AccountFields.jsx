import { ROLE_HELP, ROLE_OPTIONS, keepsTime } from '../../lib/roles.js';
import FieldRow from '../../ui/FieldRow.jsx';
import Segmented from '../../ui/Segmented.jsx';
import { countWorkDays, suggestedVacationDays } from './hours.js';

// Inputs are named like the fields of the request body, so error.field finds them.
function TextInput({ name, draft, setDraft, error, className = 'input', ...rest }) {
  return (
    <input
      className={className}
      id={`person-${name}`}
      aria-invalid={error?.field === name || undefined}
      value={draft[name]}
      onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
      {...rest}
    />
  );
}

function PersonSection({ isNew, own, ...props }) {
  return (
    <section className="section" aria-labelledby="person-section">
      <h2 className="section__title" id="person-section">Person</h2>
      <div className="fields">
        <FieldRow label="Name" id="person-displayName">
          <TextInput name="displayName" maxLength={80} autoComplete="off" {...props} />
        </FieldRow>
        <FieldRow label="Benutzername" id="person-username">
          <TextInput name="username" autoComplete="off" autoCapitalize="none" spellCheck="false" {...props} />
        </FieldRow>
        <FieldRow label={isNew ? 'Startpasswort' : 'Neues Passwort'} id="person-password">
          <TextInput name="password" autoComplete="off" spellCheck="false" {...props} />
        </FieldRow>
        {own && props.draft.password && (
          <FieldRow label="Bisheriges Passwort" id="person-currentPassword">
            <TextInput name="currentPassword" type="password" autoComplete="current-password" {...props} />
          </FieldRow>
        )}
      </div>
      <p className="fields__footer">
        {isNew
          ? 'Mindestens 10 Zeichen. Bitte persönlich weitergeben.'
          : 'Leer lassen, wenn das Passwort bleibt. Mindestens 10 Zeichen.'}
      </p>
    </section>
  );
}

function RoleSection({ draft, setDraft, error, lockRole }) {
  return (
    <section className="section" aria-labelledby="role-section">
      <h2 className="section__title" id="role-section">Rolle</h2>
      <Segmented
        name="role"
        legend="Rolle"
        options={ROLE_OPTIONS}
        value={draft.role}
        disabled={lockRole}
        invalid={error?.field === 'role'}
        onChange={(role) => setDraft({ ...draft, role })}
      />
      <p className="fields__footer role-help">
        {lockRole ? 'Die letzte aktive Leitung bleibt Leitung.' : ROLE_HELP[draft.role]}
      </p>
    </section>
  );
}

function BalanceSection({ workDays, ...props }) {
  const { draft, setDraft, error } = props;
  return (
    <section className="section" aria-labelledby="balance-section">
      <h2 className="section__title" id="balance-section">Stundenkonto und Urlaub</h2>
      <div className="fields">
        <FieldRow label="Beginn" id="person-startDate">
          <TextInput name="startDate" type="date" className="input input--date" {...props} />
        </FieldRow>
        <FieldRow label="Stundenstand bei Beginn" id="person-openingBalance">
          <input
            className="input input--number input--figures"
            id="person-openingBalance"
            aria-invalid={error?.field === 'openingBalanceMin' || undefined}
            value={draft.openingBalance}
            onChange={(event) => setDraft({ ...draft, openingBalance: event.target.value })}
          />
        </FieldRow>
        <FieldRow label="Urlaubstage pro Jahr" id="person-vacationDays">
          <TextInput
            name="vacationDays"
            type="number"
            min={0}
            max={366}
            inputMode="numeric"
            className="input input--number"
            {...props}
          />
          <span className="fields__unit">Tage</span>
        </FieldRow>
      </div>
      <p className="fields__footer">
        {'Gerechnet wird ab dem Beginn. Der Stundenstand ist der Übertrag vom Papierzettel, '
          + 'zum Beispiel 3:15 oder -2:00. '
          + `Vorschlag bei ${workDays} ${workDays === 1 ? 'Arbeitstag' : 'Arbeitstagen'}: `
          + `${suggestedVacationDays(workDays)} Urlaubstage.`}
      </p>
    </section>
  );
}

// The sections "Person", "Rolle" and, for everyone who records time, "Stundenkonto und Urlaub".
// days: the weekly hours the vacation suggestion is based on.
export default function AccountFields({
  draft, setDraft, error, isNew = false, own = false, lockRole = false, days,
}) {
  const props = { draft, setDraft, error };
  return (
    <>
      <PersonSection isNew={isNew} own={own} {...props} />
      <RoleSection {...props} lockRole={lockRole} />
      {keepsTime(draft.role) && <BalanceSection workDays={countWorkDays(days)} {...props} />}
    </>
  );
}
