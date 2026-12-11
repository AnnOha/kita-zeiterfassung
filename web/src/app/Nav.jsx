import { ROLE_NAMES } from '../lib/roles.js';
import Avatar from '../ui/Avatar.jsx';
import {
  IconAccount, IconCalendar, IconLogout, IconPeople, IconSun, IconTeam,
} from '../ui/icons.jsx';
import { useMutation } from './hooks.js';
import { Link, hrefFor, matchRoute } from './router.jsx';
import { useSession } from './session.jsx';

const TABS = [
  { to: 'month', label: 'Mein Monat', Icon: IconCalendar },
  { to: 'team', label: 'Team', Icon: IconTeam },
  { to: 'people', label: 'Personen', Icon: IconPeople },
];

// Which tab a route belongs to; the history of the own month belongs to "Mein Monat".
function tabOf({ name, params }, user) {
  if (name === 'history') return params.userId === user.id ? 'month' : 'team';
  if (name === 'person-month') return 'team';
  if (name === 'person' || name === 'new-person') return 'people';
  return name;
}

const current = (active) => (active ? 'page' : undefined);

export default function Nav({ route }) {
  const { user, logout } = useSession();
  const signOut = useMutation(logout);
  const active = tabOf(route, user);
  const tabs = TABS.filter(({ to }) => matchRoute(hrefFor(to).slice(1), user));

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
          <Avatar name={user.displayName} />
          <span className="nav__account-text">
            <span className="nav__account-name">{user.displayName}</span>
            <span className="nav__account-role">{ROLE_NAMES[user.role]}</span>
          </span>
        </Link>
        <button
          type="button"
          className="nav__logout"
          aria-busy={signOut.pending || undefined}
          onClick={() => signOut.run()}
        >
          <IconLogout />
          Abmelden
        </button>
      </div>
    </nav>
  );
}
