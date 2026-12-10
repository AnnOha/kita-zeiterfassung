// Questions about one day of a Month that the table and the print-out both ask.
export const workEntries = (day) => day.entries.filter((entry) => entry.type === 'work');
export const absences = (day) => day.entries.filter((entry) => entry.type !== 'work');

// Entered breaks plus the automatic deduction.
export const breakMinutes = (day) => workEntries(day)
  .reduce((sum, entry) => sum + entry.breakMin, day.autoBreakMin);

// "Ist" and "+/−" are only filled for days that count and have something to show.
export const showsResult = (day) => (
  day.balanceMin !== null && (day.targetMin > 0 || day.creditedMin > 0)
);
