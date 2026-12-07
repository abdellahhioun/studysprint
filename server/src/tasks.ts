import { Router } from 'express'
import type { Db } from './db.js'
import { HttpError } from './httpError.js'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export type TaskStatus = 'overdue' | 'today' | 'upcoming' | 'done' | 'none'

export interface Task {
  id: number
  title: string
  subject: string
  dueDate: string | null
  done: boolean
  status: TaskStatus
  createdAt: string
  updatedAt: string
}

interface TaskRow {
  id: number
  title: string
  subject: string
  due_date: string | null
  done: number
  created_at: string
  updated_at: string
}

const COLUMNS = 'id, title, subject, due_date, done, created_at, updated_at'

/** Calendar day of `now` in the server's timezone, as YYYY-MM-DD. */
export function localDay(now: Date): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Status is a pure calendar-day question: a task is overdue only once the whole
 * local due day has passed. Never compare a due *date* against a *timestamp* —
 * `new Date('2026-01-15')` is UTC midnight, which is already 01:00 in Paris and
 * made today's tasks look overdue from the early morning onwards.
 */
export function taskStatus(dueDate: string | null, done: boolean, now = new Date()): TaskStatus {
  if (done) return 'done'
  if (!dueDate) return 'none'

  const today = localDay(now)
  if (dueDate === today) return 'today'
  return dueDate < today ? 'overdue' : 'upcoming'
}

function toTask(row: TaskRow, now: Date): Task {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    dueDate: row.due_date,
    done: row.done === 1,
    status: taskStatus(row.due_date, row.done === 1, now),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

interface TaskInput {
  title: string
  subject: string
  dueDate: string | null
}

function readText(value: unknown, field: string, maxLength: number): string {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.length === 0) throw new HttpError(400, `${field} is required`)
  if (text.length > maxLength) {
    throw new HttpError(400, `${field} must be ${maxLength} characters or fewer`)
  }
  return text
}

function readDueDate(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    throw new HttpError(400, 'dueDate must be a YYYY-MM-DD date')
  }

  const [year, month, day] = value.split('-').map(Number) as [number, number, number]
  const probe = new Date(Date.UTC(year, month - 1, day))
  const isRealDate =
    probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day
  if (!isRealDate) throw new HttpError(400, 'dueDate is not a real calendar date')

  return value
}

function readTaskInput(body: unknown): TaskInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object')
  }
  const raw = body as Record<string, unknown>
  return {
    title: readText(raw['title'], 'title', 200),
    subject: readText(raw['subject'], 'subject', 60),
    dueDate: readDueDate(raw['dueDate']),
  }
}

function findRow(db: Db, id: number): TaskRow {
  const row = db.prepare(`SELECT ${COLUMNS} FROM tasks WHERE id = ?`).get(id) as TaskRow | undefined
  if (!row) throw new HttpError(404, `Task ${id} not found`)
  return row
}

export function createTasksRouter(db: Db): Router {
  const router = Router()

  router.get('/', (req, res) => {
    const doneFilter = req.query['done']
    const subject = req.query['subject']
    const now = new Date()

    let rows = db
      .prepare(
        `SELECT ${COLUMNS} FROM tasks
         ORDER BY done ASC, due_date IS NULL ASC, due_date ASC, id ASC`,
      )
      .all() as TaskRow[]

    if (doneFilter === 'true' || doneFilter === 'false') {
      const wanted = doneFilter === 'true' ? 1 : 0
      rows = rows.filter((row) => row.done === wanted)
    }
    if (typeof subject === 'string' && subject.trim() !== '') {
      const needle = subject.trim().toLowerCase()
      rows = rows.filter((row) => row.subject.toLowerCase() === needle)
    }

    res.json({ tasks: rows.map((row) => toTask(row, now)) })
  })

  router.post('/', (req, res) => {
    const input = readTaskInput(req.body)
    const result = db
      .prepare('INSERT INTO tasks (title, subject, due_date) VALUES (?, ?, ?)')
      .run(input.title, input.subject, input.dueDate)

    const row = findRow(db, Number(result.lastInsertRowid))
    res.status(201).json({ task: toTask(row, new Date()) })
  })

  router.get('/:id', (req, res) => {
    const row = findRow(db, Number(req.params.id))
    res.json({ task: toTask(row, new Date()) })
  })

  router.patch('/:id', (req, res) => {
    const id = Number(req.params.id)
    const existing = findRow(db, id)

    if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
      throw new HttpError(400, 'Request body must be a JSON object')
    }
    const patch = req.body as Record<string, unknown>

    const next = {
      title: patch['title'] === undefined ? existing.title : readText(patch['title'], 'title', 200),
      subject:
        patch['subject'] === undefined ? existing.subject : readText(patch['subject'], 'subject', 60),
      dueDate: patch['dueDate'] === undefined ? existing.due_date : readDueDate(patch['dueDate']),
      done: patch['done'] === undefined ? existing.done === 1 : patch['done'] === true,
    }

    if (patch['done'] !== undefined && typeof patch['done'] !== 'boolean') {
      throw new HttpError(400, 'done must be a boolean')
    }

    db.prepare(
      `UPDATE tasks
          SET title = ?, subject = ?, due_date = ?, done = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE id = ?`,
    ).run(next.title, next.subject, next.dueDate, next.done ? 1 : 0, id)

    res.json({ task: toTask(findRow(db, id), new Date()) })
  })

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id)
    findRow(db, id)
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
    res.status(204).end()
  })

  return router
}
