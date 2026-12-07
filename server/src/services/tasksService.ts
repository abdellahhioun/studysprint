import type { Db } from '../db/index.js'
import {
  deleteTaskRow,
  findTaskRow,
  insertTaskRow,
  listTaskRows,
  saveTaskRow,
  type TaskFilters,
  type TaskRecord,
  type TaskRow,
} from '../db/tasksRepository.js'
import { HttpError } from '../httpError.js'

export type { TaskFilters } from '../db/tasksRepository.js'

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

export interface TaskInput {
  title: string
  subject: string
  dueDate: string | null
}

export type TaskPatch = Partial<TaskInput> & { done?: boolean }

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

function asObject(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object')
  }
  return body as Record<string, unknown>
}

export function parseTaskInput(body: unknown): TaskInput {
  const raw = asObject(body)
  return {
    title: readText(raw['title'], 'title', 200),
    subject: readText(raw['subject'], 'subject', 60),
    dueDate: readDueDate(raw['dueDate']),
  }
}

export function parseTaskPatch(body: unknown): TaskPatch {
  const raw = asObject(body)
  const patch: TaskPatch = {}

  if (raw['title'] !== undefined) patch.title = readText(raw['title'], 'title', 200)
  if (raw['subject'] !== undefined) patch.subject = readText(raw['subject'], 'subject', 60)
  if (raw['dueDate'] !== undefined) patch.dueDate = readDueDate(raw['dueDate'])

  if (raw['done'] !== undefined) {
    if (typeof raw['done'] !== 'boolean') throw new HttpError(400, 'done must be a boolean')
    patch.done = raw['done']
  }

  return patch
}

function rowOrThrow(db: Db, id: number): TaskRow {
  const row = findTaskRow(db, id)
  if (!row) throw new HttpError(404, `Task ${id} not found`)
  return row
}

export function listTasks(db: Db, filters: TaskFilters = {}, now = new Date()): Task[] {
  return listTaskRows(db, filters).map((row) => toTask(row, now))
}

export function getTask(db: Db, id: number): Task {
  return toTask(rowOrThrow(db, id), new Date())
}

export function createTask(db: Db, input: TaskInput): Task {
  const row = insertTaskRow(db, { title: input.title, subject: input.subject, dueDate: input.dueDate })
  return toTask(row, new Date())
}

export function updateTask(db: Db, id: number, body: unknown): Task {
  const existing = rowOrThrow(db, id)
  const patch = parseTaskPatch(body)

  const record: TaskRecord = {
    title: patch.title ?? existing.title,
    subject: patch.subject ?? existing.subject,
    dueDate: patch.dueDate === undefined ? existing.due_date : patch.dueDate,
    done: patch.done ?? existing.done === 1,
  }

  saveTaskRow(db, id, record)
  return getTask(db, id)
}

export function removeTask(db: Db, id: number): void {
  rowOrThrow(db, id)
  deleteTaskRow(db, id)
}
