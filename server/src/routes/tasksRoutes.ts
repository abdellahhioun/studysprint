import { Router } from 'express'
import type { Db } from '../db/index.js'
import { HttpError } from '../httpError.js'
import {
  createTask,
  getTask,
  listTasks,
  parseTaskInput,
  removeTask,
  updateTask,
  type TaskFilters,
} from '../services/tasksService.js'

/** Reject `/api/tasks/abc`, `/api/tasks/1e0` and friends instead of binding NaN. */
function parseId(raw: string | undefined): number {
  if (raw === undefined || !/^\d+$/.test(raw)) {
    throw new HttpError(400, 'id must be a positive integer')
  }
  return Number(raw)
}

function readFilters(query: Record<string, unknown>): TaskFilters {
  const filters: TaskFilters = {}

  const done = query['done']
  if (done === 'true') filters.done = true
  else if (done === 'false') filters.done = false
  else if (done !== undefined) {
    throw new HttpError(400, 'done must be "true" or "false"')
  }

  const subject = query['subject']
  if (typeof subject === 'string' && subject.trim() !== '') filters.subject = subject.trim()

  return filters
}

export function createTasksRouter(db: Db): Router {
  const router = Router()

  router.get('/', (req, res) => {
    res.json({ tasks: listTasks(db, readFilters(req.query as Record<string, unknown>)) })
  })

  router.post('/', (req, res) => {
    res.status(201).json({ task: createTask(db, parseTaskInput(req.body)) })
  })

  router.get('/:id', (req, res) => {
    res.json({ task: getTask(db, parseId(req.params.id)) })
  })

  router.patch('/:id', (req, res) => {
    res.json({ task: updateTask(db, parseId(req.params.id), req.body) })
  })

  router.delete('/:id', (req, res) => {
    removeTask(db, parseId(req.params.id))
    res.status(204).end()
  })

  return router
}
