import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'

export type Db = Database.Database

const DEFAULT_DB_FILE = process.env['DATABASE_FILE'] ?? 'data/studysprint.db'

/**
 * Ordered list of schema migrations. Never edit one that has shipped —
 * append a new entry instead. The SQLite `user_version` pragma tracks
 * which entry a database file has already applied.
 */
const MIGRATIONS: readonly string[] = [
  `CREATE TABLE meta (
     key   TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
  `CREATE TABLE tasks (
     id         INTEGER PRIMARY KEY AUTOINCREMENT,
     title      TEXT    NOT NULL,
     subject    TEXT    NOT NULL,
     due_date   TEXT,
     done       INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
     created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
     updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
   );
   CREATE INDEX idx_tasks_due_date ON tasks (due_date);
   CREATE INDEX idx_tasks_done ON tasks (done);`,
]

function runMigrations(db: Db): void {
  const applied = db.pragma('user_version', { simple: true }) as number
  for (let version = applied; version < MIGRATIONS.length; version += 1) {
    const sql = MIGRATIONS[version]
    if (sql === undefined) break
    db.transaction(() => {
      db.exec(sql)
      db.pragma(`user_version = ${version + 1}`)
    })()
  }
}

export function createDatabase(file: string = DEFAULT_DB_FILE): Db {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new Database(file)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  runMigrations(db)
  return db
}
