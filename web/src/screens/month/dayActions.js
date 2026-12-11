import { createContext, useContext } from 'react';

// What can be done with the days of the month on screen: { addTime(day), editEntry(day, entry),
// removeAbsence(entry), asPlanned(day), isPending(day) }. null where the month is read-only.
export const DayActions = createContext(null);

export const useDayActions = () => useContext(DayActions);
