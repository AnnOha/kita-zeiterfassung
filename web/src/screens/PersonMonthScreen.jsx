import { monthOf, today } from '../lib/date.js';
import MonthView from './month/MonthView.jsx';

export default function PersonMonthScreen({ userId, month = monthOf(today()) }) {
  return <MonthView userId={userId} month={month} own={false} />;
}
