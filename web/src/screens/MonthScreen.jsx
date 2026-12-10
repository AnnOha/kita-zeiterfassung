import { useSession } from '../app/session.jsx';
import { monthOf, today } from '../lib/date.js';
import MonthView from './month/MonthView.jsx';

export default function MonthScreen({ month = monthOf(today()) }) {
  const { user } = useSession();
  return <MonthView userId={user.id} month={month} own />;
}
