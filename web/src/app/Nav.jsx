import {
  IconAccount, IconCalendar, IconLogout, IconPeople, IconSun, IconTeam,
} from '../ui/icons.jsx';
import { errorMessage } from '../lib/api.js';
import { useMutation } from './hooks.js';
import { Link, matchRoute } from './router.jsx';
import { useSession } from './session.jsx';

const ROLE_NAMES = { mitarbeiter: 'Mitarbeiter/in', leitung: 'Leitung', traeger: 'Träger' };

const TABS = [
  { to: 'month', label: 'Mein Monat', Icon: IconCalendar, path: '/monat' },
  { to: 'team', label: 'Team', Icon: IconTeam, path: '/team' },
  { to: 'people', label: 'Personen', Icon: IconPeople, path: '/personen' },
];

// Which tab a route belongs to; the history of the own month belongs to "Mein Monat".
function tabOf({ name, params }, user) {
  if (name === 'history') return params.userId === user.id ? 'month' : 'team';
  if (name === 'person-month') return 'team';
  if (name === 'person') return 'people';
  return name;
}

const current = (active) => (active ? 'page' : undefined);

export default function Nav({ route }) {
  const { user, logout } = useSession();
  const signOut = useMutation(logout);
  const active = tabOf(route, user);
  const tabs = TABS.filter(({ path }) => matchRoute(path, user));

  return (
    <nav className="nav" aria-label="Bereiche">
      <div className="nav__brand">
        <IconSun />
        <span className="nav__brand-text">
          <span className="nav__brand-name">Kita Sonnenschein</span>
          <span className="nav__brand-sub">Arbeitszeiten</span>
        </span>
      </div>
      <ul className="nav__list">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to}>
            <Link to={to} className="nav__item" aria-current={current(active === to)}>
              <Icon />
              <span>{label}</span>
            </Link>
          </li>
        ))}
        <li className="nav__tab-only">
          <Link to="password" className="nav__item" aria-current={current(active === 'password')}>
            <IconAccount />
            <span>Konto</span>
          </Link>
        </li>
      </ul>
      <div className="nav__user">
        <Link to="password" className="nav__account" aria-current={current(active === 'password')}>
          <IconAccount />
          <span className="nav__account-text">
            <span className="nav__account-name">{user.displayName}</span>
            <span className="nav__account-role">{ROLE_NAMES[user.role]}</span>
          </span>
        </Link>
        <button
          type="button"
          className="nav__logout"
          disabled={signOut.pending}
          onClick={() => signOut.run()}
        >
          <IconLogout />
          Abmelden
        </button>
        {signOut.error && <p role="alert">{errorMessage(signOut.error)}</p>}
      </div>
    </nav>
  );
}
