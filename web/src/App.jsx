import { useEffect } from 'react';
import Nav from './app/Nav.jsx';
import {
  matchRoute, navigate, startRoute, takeMovedByApp, useHashPath,
} from './app/router.jsx';
import { useSession } from './app/session.jsx';
import { OFFLINE } from './lib/api.js';
import HistoryScreen from './screens/history/HistoryScreen.jsx';
import LoginScreen from './screens/LoginScreen.jsx';
import MonthScreen from './screens/MonthScreen.jsx';
import NewPersonScreen from './screens/NewPersonScreen.jsx';
import PasswordScreen from './screens/PasswordScreen.jsx';
import PeopleScreen from './screens/PeopleScreen.jsx';
import PersonMonthScreen from './screens/PersonMonthScreen.jsx';
import PersonScreen from './screens/PersonScreen.jsx';
import TeamScreen from './screens/TeamScreen.jsx';
import { IconOffline } from './ui/icons.jsx';
import { ToastProvider, useToast } from './ui/Toast.jsx';

// Route name -> screen. Addresses and who may open them: app/routes.js.
const SCREENS = {
  month: MonthScreen,
  'person-month': PersonMonthScreen,
  history: HistoryScreen,
  team: TeamScreen,
  people: PeopleScreen,
  'new-person': NewPersonScreen,
  person: PersonScreen,
  password: PasswordScreen,
};

function SignedIn({ user }) {
  const path = useHashPath();
  const route = matchRoute(path, user);
  const { dismiss } = useToast();

  // An address that does not exist or is not meant for this person is replaced by the start
  // page. Nothing is shown in between, so nothing is loaded for the wrong address.
  useEffect(() => {
    if (route) return;
    const start = startRoute(user);
    navigate(start.name, start.params, { replace: true });
  }, [route, user]);

  useEffect(() => {
    if (takeMovedByApp()) window.scrollTo(0, 0);
  }, [path]);

  // A toast with "Rückgängig" belongs to the person who saw it.
  useEffect(() => dismiss, [dismiss]);

  if (!route) return null;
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
    <main className="page page--narrow">
      <div className="callout callout--error" role="alert">
        <IconOffline />
        <div className="callout__body">
          <p className="callout__title">Keine Verbindung</p>
          <p className="callout__text">{OFFLINE}</p>
        </div>
      </div>
      <button type="button" className="btn btn--primary" onClick={onRetry}>Noch einmal versuchen</button>
    </main>
  );
}

function Content() {
  const { status, user, retry } = useSession();
  if (status === 'checking') return null;
  if (status === 'failed') return <Unreachable onRetry={retry} />;
  return user ? <SignedIn key={user.id} user={user} /> : <LoginScreen />;
}

export default function App() {
  return (
    <ToastProvider>
      <Content />
    </ToastProvider>
  );
}
