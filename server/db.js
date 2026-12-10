import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('mitarbeiter', 'leitung', 'traeger')),
    password_hash TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    vacation_days INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    opening_balance_min INTEGER NOT NULL,
    end_date TEXT
  ) STRICT;

  CREATE TABLE IF NOT EXISTS schedules (
    user_id INTEGER NOT NULL REFERENCES users (id),
    valid_from TEXT NOT NULL,
    weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
    start TEXT,
    "end" TEXT,
    PRIMARY KEY (user_id, valid_from, weekday)
  ) STRICT;

  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id),
    date TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('work', 'vacation', 'sick')),
    start TEXT,
    "end" TEXT,
    break_min INTEGER NOT NULL,
    note TEXT NOT NULL,
    deleted_at TEXT
  ) STRICT;
  CREATE INDEX IF NOT EXISTS entries_by_user_date ON entries (user_id, date);

  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY,
    at TEXT NOT NULL,
    actor_id INTEGER NOT NULL REFERENCES users (id),
    user_id INTEGER NOT NULL REFERENCES users (id),
    date TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('create', 'update', 'delete')),
    before_json TEXT,
    after_json TEXT
  ) STRICT;
  CREATE INDEX IF NOT EXISTS audit_by_user ON audit_log (user_id, date);

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id),
    last_seen INTEGER NOT NULL
  ) STRICT;
`;

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { timeout: 5000 });
  db.exec(SCHEMA);
  return db;
}

// work must be synchronous: nothing else can run between BEGIN and COMMIT.
export function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
