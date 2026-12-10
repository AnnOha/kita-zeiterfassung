import { localDate } from '../calc/dates.js';

const actionOf = (before, after) => {
  if (!before) return 'create';
  if (!after) return 'delete';
  return 'update';
};

const json = (value) => (value === null ? null : JSON.stringify(value));

// before is null for a new entry, after is null for a deleted one. The actor's name is copied,
// so that a later rename does not rewrite the history.
export function recordChange(db, { at, actorId, userId, before, after }) {
  db.prepare(`
    INSERT INTO audit_log (at, actor_id, actor_name, user_id, date, action, before_json, after_json)
    VALUES (?, ?, (SELECT display_name FROM users WHERE id = ?), ?, ?, ?, ?, ?)
  `).run(at.toISOString(), actorId, actorId, userId, (after ?? before).date,
    actionOf(before, after), json(before), json(after));
}

// kind: 'schedule' (field 'days', before/after { validFrom, days } or null) or 'account'.
// actor: { id, displayName }; id is null for changes made with npm run setup.
export function recordAccountChange(db, { at, actor, userId, kind, field, before, after }) {
  db.prepare(`
    INSERT INTO account_log (at, actor_id, actor_name, user_id, kind, field, before_json, after_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(at.toISOString(), actor.id, actor.displayName, userId, kind, field,
    json(before ?? null), json(after ?? null));
}

// An entry moved to another month shows up in the history of both months.
function entryChanges(db, userId, month) {
  return db.prepare(`
    SELECT at, actor_name, action, date, before_json, after_json FROM audit_log
    WHERE user_id = ?
      AND (substr(date, 1, 7) = ? OR substr(before_json ->> '$.date', 1, 7) = ?)
    ORDER BY at DESC, id DESC
  `).all(userId, month, month).map((row) => ({
    kind: 'entry',
    at: row.at,
    actorName: row.actor_name,
    action: row.action,
    date: row.date,
    before: JSON.parse(row.before_json),
    after: JSON.parse(row.after_json),
  }));
}

// Schedule and account changes belong to the month in which they were made (local time).
function accountChanges(db, userId, month) {
  return db.prepare(`
    SELECT at, actor_name, kind, field, before_json, after_json FROM account_log
    WHERE user_id = ? ORDER BY at DESC, id DESC
  `).all(userId)
    .filter((row) => localDate(new Date(row.at)).startsWith(month))
    .map((row) => {
      const before = JSON.parse(row.before_json);
      const after = JSON.parse(row.after_json);
      const schedule = row.kind === 'schedule';
      return {
        kind: row.kind,
        at: row.at,
        actorName: row.actor_name,
        action: schedule ? actionOf(before, after) : 'update',
        date: schedule ? (after ?? before).validFrom : null,
        field: row.field,
        before,
        after,
      };
    });
}

export function listChanges(db, userId, month) {
  return [...entryChanges(db, userId, month), ...accountChanges(db, userId, month)]
    .sort((a, b) => b.at.localeCompare(a.at));
}
