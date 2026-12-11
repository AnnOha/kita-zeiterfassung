import { InputError } from '../../lib/api.js';
import { today } from '../../lib/date.js';
import { keepsTime } from '../../lib/roles.js';
import { parseMinutes } from '../../lib/time.js';
import { EMPTY_WEEK, balanceInput } from './hours.js';

// The form keeps text as typed; toAccountBody turns it into the request body.
export const draftFrom = (person) => ({
  displayName: person?.displayName ?? '',
  username: person?.username ?? '',
  role: person?.role ?? 'mitarbeiter',
  password: '',
  currentPassword: '',
  startDate: person?.startDate ?? today(),
  openingBalance: balanceInput(person?.openingBalanceMin ?? 0),
  vacationDays: String(person?.vacationDays ?? 30),
});

// For POST and PATCH. A Träger keeps no time account; a new one gets an empty one.
// own: a Leitung changes her own account; a new password then needs the current one (SPEC §7).
export function toAccountBody(draft, { isNew, own = false }) {
  const account = { displayName: draft.displayName, username: draft.username, role: draft.role };
  if (draft.password) account.password = draft.password;
  if (draft.password && own) account.currentPassword = draft.currentPassword;
  if (!keepsTime(draft.role)) {
    return isNew ? { ...account, vacationDays: 0, openingBalanceMin: 0, days: EMPTY_WEEK } : account;
  }
  const openingBalanceMin = parseMinutes(draft.openingBalance);
  if (openingBalanceMin === null) {
    throw new InputError(
      'Den Stundenstand bitte als Stunden:Minuten angeben, zum Beispiel 3:15 oder -2:00.',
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
