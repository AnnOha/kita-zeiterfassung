// The password hash is deliberately not part of a user object, so it cannot end up in a response.
const COLUMNS = `id, username, display_name, role, active, vacation_days, start_date,
  opening_balance_min`;

const toUser = (row) => ({
  id: row.id,
  username: row.username,
  displayName: row.display_name,
  role: row.role,
  active: row.active === 1,
  vacationDays: row.vacation_days,
  startDate: row.start_date,
  openingBalanceMin: row.opening_balance_min,
});

export function listUsers(db) {
  return db.prepare(`SELECT ${COLUMNS} FROM users`).all()
    .map(toUser)
    .sort((a, b) => a.displayName.localeCompare(b.displayName, 'de'));
}

export function findUser(db, id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM users WHERE id = ?`).get(id);
  return row ? toUser(row) : null;
}

export function findCredentials(db, username) {
  const row = db.prepare('SELECT id, password_hash, active FROM users WHERE username = ?')
    .get(username);
  return row ? { id: row.id, passwordHash: row.password_hash, active: row.active === 1 } : null;
}

export function countActiveLeitung(db) {
  return db.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'leitung' AND active = 1")
    .get().total;
}

export function insertUser(db, user, passwordHash) {
  const result = db.prepare(`
    INSERT INTO users (username, display_name, role, password_hash, vacation_days, start_date,
      opening_balance_min)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(user.username, user.displayName, user.role, passwordHash, user.vacationDays,
    user.startDate, user.openingBalanceMin);
  return Number(result.lastInsertRowid);
}

export function updateUser(db, user) {
  db.prepare(`
    UPDATE users SET username = ?, display_name = ?, role = ?, active = ?, vacation_days = ?,
      start_date = ?, opening_balance_min = ?
    WHERE id = ?
  `).run(user.username, user.displayName, user.role, user.active ? 1 : 0, user.vacationDays,
    user.startDate, user.openingBalanceMin, user.id);
}

export function setPasswordHash(db, id, passwordHash) {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, id);
}

// The day an account was deactivated, null while it is active. Not part of a user object,
// because the API does not expose it.
export function findEndDate(db, id) {
  return db.prepare('SELECT end_date FROM users WHERE id = ?').get(id).end_date;
}

export function setEndDate(db, id, date) {
  db.prepare('UPDATE users SET end_date = ? WHERE id = ?').run(date, id);
}
