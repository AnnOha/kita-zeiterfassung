import { ApiError } from '../../lib/api.js';
import { today } from '../../lib/date.js';
import { parseMinutes } from '../../lib/time.js';
import { EMPTY_WEEK, balanceInput } from './hours.js';
import { keepsTime } from './roles.js';

// The form keeps text as typed; toAccountBody turns it into the request body.
export const draftFrom = (person) => ({
  displayName: person?.displayName ?? '',
  username: person?.username ?? '',
  role: person?.role ?? 'mitarbeiter',
  password: '',
  startDate: person?.startDate ?? today(),
  openingBalance: balanceInput(person?.openingBalanceMin ?? 0),
  vacationDays: String(person?.vacationDays ?? 30),
});

// For POST and PATCH. A Träger keeps no time account; a new one gets an empty one.
export function toAccountBody(draft, { isNew }) {
  const account = { displayName: draft.displayName, username: draft.username, role: draft.role };
  if (draft.password) account.password = draft.password;
  if (!keepsTime(draft.role)) {
    return isNew ? { ...account, vacationDays: 0, openingBalanceMin: 0, days: EMPTY_WEEK } : account;
  }
  const openingBalanceMin = parseMinutes(draft.openingBalance);
  if (openingBalanceMin === null) {
    throw new ApiError(
      'Den Stundenstand bitte als Stunden:Minuten angeben, zum Beispiel 3:15 oder -2:00.',
      0,
      'openingBalanceMin',
    );
  }
  return {
    ...account,
    startDate: draft.startDate,
    openingBalanceMin,
    vacationDays: draft.vacationDays === '' ? null : Number(draft.vacationDays),
  };
}
