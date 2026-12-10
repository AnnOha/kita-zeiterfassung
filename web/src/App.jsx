import { useEffect } from 'react';
import Nav from './app/Nav.jsx';
import {
  matchRoute, navigate, startRoute, useHashPath, useRoute,
} from './app/router.jsx';
import { useSession } from './app/session.jsx';
import HistoryScreen from './screens/HistoryScreen.jsx';
import LoginScreen from './screens/LoginScreen.jsx';
import MonthScreen from './screens/MonthScreen.jsx';
import PasswordScreen from './screens/PasswordScreen.jsx';
import PeopleScreen from './screens/PeopleScreen.jsx';
import PersonMonthScreen from './screens/PersonMonthScreen.jsx';
import PersonScreen from './screens/PersonScreen.jsx';
import TeamScreen from './screens/TeamScreen.jsx';

// Route name -> screen. Addresses and who may open them: app/router.jsx.
const SCREENS = {
  month: MonthScreen,
  'person-month': PersonMonthScreen,
  history: HistoryScreen,
  team: TeamScreen,
  people: PeopleScreen,
  person: PersonScreen,
  password: PasswordScreen,
};

function SignedIn({ user }) {
  const path = useHashPath();
  const route = useRoute();

  useEffect(() => {
    if (matchRoute(path, user)) return;
    const start = startRoute(user);
    navigate(start.name, start.params, { replace: true });
  }, [path, user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);

  const Screen = SCREENS[route.name];
  return (
    <div className="app">
      <Nav route={route} />
      <main className="main">
        <Screen key={path} {...route.params} />
      </main>
    </div>
  );
}

function Unreachable({ onRetry }) {
  return (
    <main className="page">
      <p role="alert">Keine Verbindung zum Kita-PC. Ist das Gerät im Kita-WLAN?</p>
      <button type="button" onClick={onRetry}>Noch einmal versuchen</button>
    </main>
  );
}

export default function App() {
  const { status, user, retry } = useSession();
  if (status === 'checking') return null;
  if (status === 'failed') return <Unreachable onRetry={retry} />;
  return user ? <SignedIn user={user} /> : <LoginScreen />;
}
