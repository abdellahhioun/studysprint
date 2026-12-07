import type { Db } from './index.js'

/** A task exactly as stored: snake_case columns, `done` as 0 | 1. */
export interface TaskRow {
  id: number
  title: string
  subject: string
  due_date: string | null
  done: number
  created_at: string
  updated_at: string
}

export interface TaskFilters {
  done?: boolean
  subject?: string
}

export interface TaskRecord {
  title: string
  subject: string
  dueDate: string | null
  done: boolean
}

const COLUMNS = 'id, title, subject, due_date, done, created_at, updated_at'

const ORDER_BY = 'ORDER BY done ASC, due_date IS NULL ASC, due_date ASC, id ASC'

export function listTaskRows(db: Db, filters: TaskFilters = {}): TaskRow[] {
  const clauses: string[] = []
  const params: unknown[] = []

  if (filters.done !== undefined) {
    clauses.push('done = ?')
    params.push(filters.done ? 1 : 0)
  }
  if (filters.subject !== undefined) {
    clauses.push('LOWER(subject) = LOWER(?)')
    params.push(filters.subject)
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : ''
  return db
    .prepare(`SELECT ${COLUMNS} FROM tasks ${where} ${ORDER_BY}`)
    .all(...params) as TaskRow[]
}

export function findTaskRow(db: Db, id: number): TaskRow | undefined {
  return db.prepare(`SELECT ${COLUMNS} FROM tasks WHERE id = ?`).get(id) as TaskRow | undefined
}

export function insertTaskRow(db: Db, record: Omit<TaskRecord, 'done'>): TaskRow {
  const result = db
    .prepare('INSERT INTO tasks (title, subject, due_date) VALUES (?, ?, ?)')
    .run(record.title, record.subject, record.dueDate)

  const row = findTaskRow(db, Number(result.lastInsertRowid))
  if (!row) throw new Error('insertTaskRow: row vanished after insert')
  return row
}

export function saveTaskRow(db: Db, id: number, record: TaskRecord): void {
  db.prepare(
    `UPDATE tasks
        SET title = ?, subject = ?, due_date = ?, done = ?,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?`,
  ).run(record.title, record.subject, record.dueDate, record.done ? 1 : 0, id)
}

export function deleteTaskRow(db: Db, id: number): void {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
}
