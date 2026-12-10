const COLUMNS = 'id, user_id, date, type, start, "end", break_min, note';

const toEntry = (row) => ({
  id: row.id,
  date: row.date,
  type: row.type,
  start: row.start,
  end: row.end,
  breakMin: row.break_min,
  note: row.note,
});

export function listEntries(db, userId) {
  return db.prepare(`
    SELECT ${COLUMNS} FROM entries
    WHERE user_id = ? AND deleted_at IS NULL ORDER BY date, start
  `).all(userId).map(toEntry);
}

export function listEntriesOn(db, userId, date) {
  return db.prepare(`
    SELECT ${COLUMNS} FROM entries
    WHERE user_id = ? AND date = ? AND deleted_at IS NULL ORDER BY start
  `).all(userId, date).map(toEntry);
}

export function findEntry(db, id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM entries WHERE id = ? AND deleted_at IS NULL`)
    .get(id);
  return row ? { userId: row.user_id, entry: toEntry(row) } : null;
}

export function insertEntry(db, userId, { date, type, start, end, breakMin, note }) {
  const row = db.prepare(`
    INSERT INTO entries (user_id, date, type, start, "end", break_min, note)
    VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING ${COLUMNS}
  `).get(userId, date, type, start, end, breakMin, note);
  return toEntry(row);
}

export function updateEntry(db, id, { date, start, end, breakMin, note }) {
  const row = db.prepare(`
    UPDATE entries SET date = ?, start = ?, "end" = ?, break_min = ?, note = ?
    WHERE id = ? RETURNING ${COLUMNS}
  `).get(date, start, end, breakMin, note, id);
  return toEntry(row);
}

export function markDeleted(db, id, at) {
  db.prepare('UPDATE entries SET deleted_at = ? WHERE id = ?').run(at.toISOString(), id);
}

// The date of the first entry that is not deleted, or null.
export function firstEntryDate(db, userId) {
  return db.prepare(`
    SELECT MIN(date) AS first FROM entries WHERE user_id = ? AND deleted_at IS NULL
  `).get(userId).first;
}
