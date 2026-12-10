import { useEffect, useState } from 'react';
import { useQuery } from '../../app/hooks.js';
import { useSession } from '../../app/session.jsx';
import LoadError from '../../ui/LoadError.jsx';
import Loading from '../../ui/Loading.jsx';
import ToastRegion, { useToast } from '../../ui/Toast.jsx';
import DayList from './DayList.jsx';
import { formatDays } from './day.js';
import MissingDays from './MissingDays.jsx';
import MonthActions from './MonthActions.jsx';
import MonthHeader from './MonthHeader.jsx';
import MonthSheet from './MonthSheet.jsx';
import NotStarted from './NotStarted.jsx';
import Summary from './Summary.jsx';
import Timesheet from './Timesheet.jsx';
import TodayCard from './TodayCard.jsx';
import useQuickEntry from './useQuickEntry.js';

const FLASH_MS = 1400;

function absenceSummary(type, count) {
  if (type === 'sick') return `${count} ${count === 1 ? 'Krankheitstag' : 'Krankheitstage'} eingetragen`;
  return `${formatDays(count)} Urlaub eingetragen`;
}

// A month of one person: the own month ("Mein Monat") or someone else's, seen from the team.
export default function MonthView({ userId, month, own }) {
  const { user } = useSession();
  const readOnly = user.role === 'traeger';
  const { data, error, reload } = useQuery(`/users/${userId}/month/${month}`);
  const { toast, show: showToast, dismiss } = useToast();
  const [sheet, setSheet] = useState(null);
  const [flashDate, setFlashDate] = useState(null);
  const [justBooked, setJustBooked] = useState(false);

  useEffect(() => {
    if (!flashDate) return undefined;
    const timer = setTimeout(() => setFlashDate(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flashDate]);

  function refresh(date, booked = false) {
    setSheet(null);
    reload();
    setFlashDate(date);
    setJustBooked(booked);
  }

  function changed(date, message) {
    refresh(date);
    showToast({ text: message });
  }

  function booked({ type, from }, { created, skipped }) {
    refresh(from);
    const summary = absenceSummary(type, created);
    if (skipped.length > 0) setSheet({ kind: 'skipped', title: summary, skipped });
    else showToast({ text: created > 0 ? `${summary}.` : 'In diesem Zeitraum liegt kein Arbeitstag.' });
  }

  const quick = useQuickEntry({
    userId, today: data?.today, onChanged: refresh, showToast,
  });

  const actions = readOnly ? null : {
    ...quick,
    addTime: (day) => setSheet({ kind: 'entry', day }),
    editEntry: (day, entry) => setSheet({ kind: 'entry', day, entry }),
    removeAbsence: (entry) => setSheet({ kind: 'delete', entry }),
  };

  const name = data?.user.displayName ?? (own ? user.displayName : null);
  const todayRow = own && data?.days.find((day) => day.date === data.today);
  const notStarted = data?.days.every((day) => day.status === 'before-start');

  return (
    <div className="page page--wide">
      <MonthHeader userId={userId} month={month} name={name} own={own} readOnly={readOnly} />
      {error && <LoadError error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {notStarted && (
        <NotStarted
          userId={userId}
          own={own}
          ownStartDate={user.startDate}
          name={data.user.displayName}
          today={data.today}
        />
      )}
      {data && !notStarted && (
        <div className="month">
          {(todayRow || data.days.some((day) => day.status === 'missing')) && (
            <div className="month__lead">
              {todayRow && <TodayCard day={todayRow} actions={actions} justDone={justBooked} />}
              <MissingDays days={data.days} />
            </div>
          )}
          <aside className="month__aside" aria-label="Stundenkonto und Urlaub">
            <Summary data={data} />
            <MonthActions
              userId={userId}
              month={month}
              onAddAbsence={actions && (() => setSheet({ kind: 'absence' }))}
            />
          </aside>
          <div className="month__list">
            <DayList data={data} own={own} actions={actions} flashDate={flashDate} />
          </div>
        </div>
      )}
      {data && <Timesheet data={data} />}
      {sheet && (
        <MonthSheet
          sheet={sheet}
          userId={userId}
          today={data.today}
          onChanged={changed}
          onBooked={booked}
          onDelete={(entry) => setSheet({ kind: 'delete', entry })}
          onClose={() => setSheet(null)}
        />
      )}
      <ToastRegion toast={toast} onDismiss={dismiss} />
    </div>
  );
}
