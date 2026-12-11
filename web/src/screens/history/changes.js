import { localDate } from '../../lib/date.js';

// Changes grouped by the local day on which they were made, in the order of the server.
export function groupByDay(changes) {
  const groups = [];
  for (const change of changes) {
    const day = localDate(new Date(change.at));
    if (groups.at(-1)?.day !== day) groups.push({ day, changes: [] });
    groups.at(-1).changes.push(change);
  }
  return groups;
}
