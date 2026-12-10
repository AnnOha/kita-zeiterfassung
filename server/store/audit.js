// before is null for a new entry, after is null for a deleted one.
export function recordChange(db, { at, actorId, userId, before, after }) {
  let action = 'update';
  if (!before) action = 'create';
  if (!after) action = 'delete';
  db.prepare(`
    INSERT INTO audit_log (at, actor_id, user_id, date, action, before_json, after_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(at.toISOString(), actorId, userId, (after ?? before).date, action,
    before && JSON.stringify(before), after && JSON.stringify(after));
}

// An entry moved to another month shows up in the history of both months.
export function listChanges(db, userId, month) {
  return db.prepare(`
    SELECT a.at, u.display_name, a.action, a.date, a.before_json, a.after_json
    FROM audit_log a JOIN users u ON u.id = a.actor_id
    WHERE a.user_id = ?
      AND (substr(a.date, 1, 7) = ? OR substr(a.before_json ->> '$.date', 1, 7) = ?)
    ORDER BY a.at DESC, a.id DESC
  `).all(userId, month, month).map((row) => ({
    at: row.at,
    actorName: row.display_name,
    action: row.action,
    date: row.date,
    before: JSON.parse(row.before_json),
    after: JSON.parse(row.after_json),
  }));
}
