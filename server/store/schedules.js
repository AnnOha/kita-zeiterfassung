export function listRules(db, userId) {
  const rows = db.prepare(`
    SELECT valid_from, weekday, start, "end" FROM schedules
    WHERE user_id = ? ORDER BY valid_from, weekday
  `).all(userId);
  return [...Map.groupBy(rows, (row) => row.valid_from)].map(([validFrom, days]) => ({
    validFrom,
    days: days.map(({ weekday, start, end }) => ({ weekday, start, end })),
  }));
}

// days must contain all seven weekdays, so that an existing rule is replaced completely.
export function saveRule(db, userId, { validFrom, days }) {
  const insert = db.prepare(`
    INSERT OR REPLACE INTO schedules (user_id, valid_from, weekday, start, "end")
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const day of days) insert.run(userId, validFrom, day.weekday, day.start, day.end);
}

// Keeps the first rule covering the start date when that date is corrected to an earlier one.
export function pullFirstRuleBack(db, userId, date) {
  const { first } = db.prepare('SELECT MIN(valid_from) AS first FROM schedules WHERE user_id = ?')
    .get(userId);
  if (first > date) {
    db.prepare('UPDATE schedules SET valid_from = ? WHERE user_id = ? AND valid_from = ?')
      .run(date, userId, first);
  }
}

export function deleteRule(db, userId, validFrom) {
  db.prepare('DELETE FROM schedules WHERE user_id = ? AND valid_from = ?').run(userId, validFrom);
}
