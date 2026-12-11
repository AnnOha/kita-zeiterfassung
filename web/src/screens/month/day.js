// Facts about one day of the Month answer (SPEC §7), shared by the list, the card and the print.

export const ABSENCE_NAMES = { vacation: 'Urlaub', sick: 'Krank' };

export const workEntries = (day) => day.entries.filter((entry) => entry.type === 'work');
export const absences = (day) => day.entries.filter((entry) => entry.type !== 'work');

export const breakMinutes = (day) => workEntries(day)
  .reduce((sum, entry) => sum + entry.breakMin, day.autoBreakMin);

// "Ist" and the balance are only shown for days that count and have something to show.
export const showsResult = (day) => (
  day.balanceMin !== null && (day.targetMin > 0 || day.creditedMin > 0)
);

// Work can only be recorded up to today, and not on vacation or before the start.
export const canAddTime = (day, today) => (
  day.date <= today && !['before-start', 'vacation'].includes(day.status)
);
