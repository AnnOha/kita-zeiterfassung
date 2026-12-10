import { useState } from 'react';
import { useQuery } from '../app/hooks.js';
import { Link } from '../app/router.jsx';
import Avatar from '../ui/Avatar.jsx';
import { IconChevronRight, IconPlus } from '../ui/icons.jsx';
import LoadError from '../ui/LoadError.jsx';
import Loading from '../ui/Loading.jsx';
import ToastRegion, { useToast } from '../ui/Toast.jsx';
import ClosureSheet from './people/ClosureSheet.jsx';
import { formatDays, formatNumericDate } from './people/format.js';
import { ROLE_NAMES, keepsTime } from './people/roles.js';

function describe(person) {
  if (!keepsTime(person.role)) return ROLE_NAMES[person.role];
  return `${ROLE_NAMES[person.role]} · ${formatDays(person.vacationDays)} Urlaub · Beginn ${formatNumericDate(person.startDate)}`;
}

function PersonRow({ person }) {
  return (
    <li>
      <Link to="person" params={{ userId: person.id }} className={person.active ? 'row' : 'row is-inactive'}>
        <Avatar name={person.displayName} />
        <span className="row__text">
          <span className="row__title">
            {person.displayName}
            {!person.active && <>{' '}<span className="tag">deaktiviert</span></>}
          </span>
          <span className="row__sub">{describe(person)}</span>
        </span>
        <IconChevronRight className="row__chevron" />
      </Link>
    </li>
  );
}

function PeopleGroup({ title, people }) {
  if (people.length === 0) return null;
  const id = `people-${title}`;
  return (
    <section className="section" aria-labelledby={id}>
      <h2 className="section__title" id={id}>{title}</h2>
      <ul className="group group--inset-avatar">
        {people.map((person) => <PersonRow key={person.id} person={person} />)}
      </ul>
    </section>
  );
}

function ClosureCard({ users }) {
  const [open, setOpen] = useState(false);
  const { toast, show, dismiss } = useToast();

  function booked(text) {
    setOpen(false);
    show({ text });
  }

  return (
    <section className="note-card" aria-labelledby="closure-title">
      <h2 className="note-card__title" id="closure-title">Sommerschließzeit</h2>
      <p>Trägt für alle aktiven Personen auf einmal Urlaub ein. Wochenenden, freie Tage und Feiertage bleiben leer.</p>
      <button type="button" className="btn" onClick={() => setOpen(true)}>Zeitraum eintragen</button>
      {open && <ClosureSheet users={users} onClose={() => setOpen(false)} onBooked={booked} />}
      <ToastRegion toast={toast} onDismiss={dismiss} />
    </section>
  );
}

function PeopleList({ users }) {
  return (
    <div className="people-layout">
      <div className="stack">
        <PeopleGroup title="Aktiv" people={users.filter((user) => user.active)} />
        <PeopleGroup title="Deaktiviert" people={users.filter((user) => !user.active)} />
      </div>
      <ClosureCard users={users} />
    </div>
  );
}

export default function PeopleScreen() {
  const { data, error, reload } = useQuery('/users');

  let content = <Loading />;
  if (error) content = <LoadError error={error} retry={reload} />;
  else if (data) content = <PeopleList users={data.users} />;

  return (
    <div className="page page--medium">
      <header className="page-header">
        <div className="page-header__row">
          <h1 className="title">Personen</h1>
          <Link to="person" params={{ userId: 'neu' }} className="btn btn--primary page-header__action">
            <IconPlus />
            Person anlegen
          </Link>
        </div>
      </header>
      {content}
    </div>
  );
}
