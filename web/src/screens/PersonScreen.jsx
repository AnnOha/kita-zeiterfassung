import { useQuery } from '../app/hooks.js';
import { useSession } from '../app/session.jsx';
import { keepsTime } from '../lib/roles.js';
import LoadError, { NotFound } from '../ui/LoadError.jsx';
import Loading from '../ui/Loading.jsx';
import { useToast } from '../ui/Toast.jsx';
import AccountForm from './people/AccountForm.jsx';
import ActivationSection from './people/ActivationSection.jsx';
import PersonFrame from './people/PersonFrame.jsx';
import ScheduleForm from './people/ScheduleForm.jsx';

const isLastActiveLeitung = (person, users) => person.role === 'leitung' && person.active
  && users.filter((user) => user.role === 'leitung' && user.active).length === 1;

export default function PersonScreen({ userId }) {
  const { user: me, updateUser, logout } = useSession();
  const people = useQuery('/users');
  const schedule = useQuery(`/users/${userId}/schedule`);
  const { show } = useToast();

  const failure = people.error ?? schedule.error;
  if (failure) {
    const retry = () => {
      people.reload();
      schedule.reload();
    };
    return <PersonFrame title="Person"><LoadError error={failure} retry={retry} /></PersonFrame>;
  }
  if (!people.data || !schedule.data) return <PersonFrame title="Person"><Loading /></PersonFrame>;

  const person = people.data.users.find((user) => user.id === userId);
  if (!person) return <PersonFrame title="Person"><NotFound /></PersonFrame>;
  const lastLeitung = isLastActiveLeitung(person, people.data.users);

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
    <PersonFrame title={person.displayName}>
      <div className="stack">
        <AccountForm
          person={person}
          own={person.id === me.id}
          lockRole={lastLeitung}
          days={(schedule.data.upcoming ?? schedule.data).days}
          onSaved={saved}
        />
        {keepsTime(person.role) && (
          <ScheduleForm userId={person.id} schedule={schedule.data} onSaved={scheduleSaved} />
        )}
        <ActivationSection person={person} isLastLeitung={lastLeitung} onChanged={activationChanged} />
      </div>
    </PersonFrame>
  );
}
