import { useQuery } from '../app/hooks.js';
import { Link } from '../app/router.jsx';
import { useSession } from '../app/session.jsx';
import { IconChevronLeft } from '../ui/icons.jsx';
import LoadError from '../ui/LoadError.jsx';
import Loading from '../ui/Loading.jsx';
import ToastRegion, { useToast } from '../ui/Toast.jsx';
import AccountForm from './people/AccountForm.jsx';
import ActivationSection from './people/ActivationSection.jsx';
import NewPersonForm from './people/NewPersonForm.jsx';
import { keepsTime } from './people/roles.js';
import ScheduleForm from './people/ScheduleForm.jsx';

function Frame({ title, children }) {
  return (
    <div className="page page--narrow">
      <header className="page-header">
        <Link to="people" className="backlink">
          <IconChevronLeft />
          <span>Personen</span>
        </Link>
        <div className="page-header__row"><h1 className="title">{title}</h1></div>
      </header>
      {children}
    </div>
  );
}

const isLastActiveLeitung = (person, users) => person.role === 'leitung' && person.active
  && users.filter((user) => user.role === 'leitung' && user.active).length === 1;

function PersonEditor({
  person, users, schedule, onSaved, onScheduleSaved, onActivation,
}) {
  return (
    <div className="stack">
      <AccountForm
        person={person}
        lockRole={isLastActiveLeitung(person, users)}
        days={(schedule.upcoming ?? schedule).days}
        onSaved={onSaved}
      />
      {keepsTime(person.role) && (
        <ScheduleForm userId={person.id} schedule={schedule} onSaved={onScheduleSaved} />
      )}
      <ActivationSection
        person={person}
        isLastLeitung={isLastActiveLeitung(person, users)}
        onChanged={onActivation}
      />
    </div>
  );
}

function EditPerson({ userId }) {
  const { user: me, updateUser, logout } = useSession();
  const people = useQuery('/users');
  const schedule = useQuery(`/users/${userId}/schedule`);
  const { toast, show, dismiss } = useToast();

  const failure = people.error ?? schedule.error;
  if (failure) {
    const retry = () => {
      people.reload();
      schedule.reload();
    };
    return <Frame title="Person"><LoadError error={failure} retry={retry} /></Frame>;
  }
  if (!people.data || !schedule.data) return <Frame title="Person"><Loading /></Frame>;

  const person = people.data.users.find((user) => user.id === userId);

  function saved(user) {
    if (user.id === me.id) updateUser(user);
    people.reload();
    show({ text: 'Gespeichert.' });
  }

  function scheduleSaved() {
    schedule.reload();
    show({ text: 'Gespeichert.' });
  }

  // Whoever deactivates their own account is signed out by the server at once.
  function activationChanged(user) {
    if (user.id === me.id && !user.active) logout();
    else saved(user);
  }

  return (
    <Frame title={person.displayName}>
      <PersonEditor
        person={person}
        users={people.data.users}
        schedule={schedule.data}
        onSaved={saved}
        onScheduleSaved={scheduleSaved}
        onActivation={activationChanged}
      />
      <ToastRegion toast={toast} onDismiss={dismiss} />
    </Frame>
  );
}

export default function PersonScreen({ userId }) {
  if (userId === 'neu') return <Frame title="Neue Person"><NewPersonForm /></Frame>;
  return <EditPerson userId={userId} />;
}
