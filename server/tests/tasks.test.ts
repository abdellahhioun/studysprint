import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createDatabase, type Db } from '../src/db/index.js'

describe('/api/tasks', () => {
  let db: Db
  let app: ReturnType<typeof createApp>

  beforeEach(() => {
    db = createDatabase(':memory:')
    app = createApp(db)
  })

  afterEach(() => {
    db.close()
    vi.useRealTimers()
  })

  const newTask = (overrides: Record<string, unknown> = {}) => ({
    title: 'Read chapter 4',
    subject: 'Biology',
    dueDate: '2026-03-10',
    ...overrides,
  })

  describe('POST /api/tasks', () => {
    it('creates a task and returns it', async () => {
      const response = await request(app).post('/api/tasks').send(newTask())

      expect(response.status).toBe(201)
      expect(response.body.task).toMatchObject({
        id: 1,
        title: 'Read chapter 4',
        subject: 'Biology',
        dueDate: '2026-03-10',
        done: false,
      })
      expect(response.body.task.createdAt).toEqual(expect.any(String))
    })

    it('trims the title and subject', async () => {
      const response = await request(app)
        .post('/api/tasks')
        .send(newTask({ title: '  Revise mitosis  ', subject: ' Biology ' }))

      expect(response.body.task.title).toBe('Revise mitosis')
      expect(response.body.task.subject).toBe('Biology')
    })

    it('accepts a task with no due date', async () => {
      const response = await request(app).post('/api/tasks').send(newTask({ dueDate: null }))

      expect(response.status).toBe(201)
      expect(response.body.task.dueDate).toBeNull()
      expect(response.body.task.status).toBe('none')
    })

    it('rejects a missing subject', async () => {
      const response = await request(app).post('/api/tasks').send(newTask({ subject: '' }))

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ error: 'subject is required' })
    })

    it('rejects a missing title', async () => {
      const response = await request(app).post('/api/tasks').send({ subject: 'Biology' })

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('title is required')
    })

    it('rejects a badly formatted due date', async () => {
      const response = await request(app).post('/api/tasks').send(newTask({ dueDate: '10/03/2026' }))

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('dueDate must be a YYYY-MM-DD date')
    })

    it('rejects a calendar date that does not exist', async () => {
      const response = await request(app).post('/api/tasks').send(newTask({ dueDate: '2026-02-31' }))

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('dueDate is not a real calendar date')
    })
  })

  describe('GET /api/tasks', () => {
    it('returns tasks ordered by due date, done ones last', async () => {
      await request(app).post('/api/tasks').send(newTask({ title: 'Later', dueDate: '2026-03-20' }))
      await request(app).post('/api/tasks').send(newTask({ title: 'Sooner', dueDate: '2026-03-01' }))
      await request(app).post('/api/tasks').send(newTask({ title: 'Someday', dueDate: null }))

      const response = await request(app).get('/api/tasks')

      expect(response.status).toBe(200)
      expect(response.body.tasks.map((task: { title: string }) => task.title)).toEqual([
        'Sooner',
        'Later',
        'Someday',
      ])
    })

    it('filters by subject and by done state', async () => {
      await request(app).post('/api/tasks').send(newTask({ title: 'Bio 1', subject: 'Biology' }))
      await request(app).post('/api/tasks').send(newTask({ title: 'Math 1', subject: 'Maths' }))
      await request(app)
        .post('/api/tasks')
        .send(newTask({ title: 'Bio 2', subject: 'Biology' }))

      await request(app).patch('/api/tasks/3').send({ done: true })

      const biology = await request(app).get('/api/tasks?subject=biology')
      const open = await request(app).get('/api/tasks?done=false')
      const done = await request(app).get('/api/tasks?done=true')

      expect(biology.body.tasks).toHaveLength(2)
      expect(open.body.tasks.map((task: { title: string }) => task.title)).toEqual(['Bio 1', 'Math 1'])
      expect(done.body.tasks.map((task: { title: string }) => task.title)).toEqual(['Bio 2'])
    })

    it('derives status from the due date', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-03-10T09:00:00Z'))

      await request(app).post('/api/tasks').send(newTask({ title: 'Past', dueDate: '2026-03-01' }))
      await request(app).post('/api/tasks').send(newTask({ title: 'Today', dueDate: '2026-03-10' }))
      await request(app).post('/api/tasks').send(newTask({ title: 'Future', dueDate: '2026-03-11' }))

      const response = await request(app).get('/api/tasks')
      const byTitle = Object.fromEntries(
        response.body.tasks.map((task: { title: string; status: string }) => [task.title, task.status]),
      )

      expect(byTitle).toEqual({ Past: 'overdue', Today: 'today', Future: 'upcoming' })
    })

    it('keeps a task due today as "today" after 13:00 local time (regression)', async () => {
      // Paris is UTC+1 in January, so 12:30Z is 13:30 local on the same calendar day.
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-01-15T12:30:00Z'))

      await request(app)
        .post('/api/tasks')
        .send(newTask({ title: 'Due today', dueDate: '2026-01-15' }))

      const response = await request(app).get('/api/tasks')

      expect(response.body.tasks[0].status).toBe('today')
    })
  })

  describe('PATCH /api/tasks/:id', () => {
    it('edits title, subject and due date', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app)
        .patch('/api/tasks/1')
        .send({ title: 'Read chapter 5', subject: 'Chemistry', dueDate: '2026-04-02' })

      expect(response.status).toBe(200)
      expect(response.body.task).toMatchObject({
        id: 1,
        title: 'Read chapter 5',
        subject: 'Chemistry',
        dueDate: '2026-04-02',
        done: false,
      })
    })

    it('marks a task done and back to open', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const done = await request(app).patch('/api/tasks/1').send({ done: true })
      expect(done.body.task.done).toBe(true)
      expect(done.body.task.status).toBe('done')

      const reopened = await request(app).patch('/api/tasks/1').send({ done: false })
      expect(reopened.body.task.done).toBe(false)
    })

    it('clears the due date with null', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app).patch('/api/tasks/1').send({ dueDate: null })

      expect(response.body.task.dueDate).toBeNull()
    })

    it('leaves untouched fields alone', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app).patch('/api/tasks/1').send({ title: 'New title' })

      expect(response.body.task.subject).toBe('Biology')
      expect(response.body.task.dueDate).toBe('2026-03-10')
    })

    it('rejects an invalid done value', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app).patch('/api/tasks/1').send({ done: 'yes' })

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('done must be a boolean')
    })

    it('returns 404 for an unknown task', async () => {
      const response = await request(app).patch('/api/tasks/99').send({ done: true })

      expect(response.status).toBe(404)
      expect(response.body.error).toBe('Task 99 not found')
    })
  })

  describe('DELETE /api/tasks/:id', () => {
    it('removes the task', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app).delete('/api/tasks/1')

      expect(response.status).toBe(204)
      expect(db.prepare('SELECT COUNT(*) AS total FROM tasks').get()).toEqual({ total: 0 })
    })

    it('returns 404 the second time', async () => {
      await request(app).post('/api/tasks').send(newTask())
      await request(app).delete('/api/tasks/1')

      const response = await request(app).delete('/api/tasks/1')

      expect(response.status).toBe(404)
    })
  })

  describe('GET /api/tasks/:id', () => {
    it('returns one task', async () => {
      await request(app).post('/api/tasks').send(newTask())

      const response = await request(app).get('/api/tasks/1')

      expect(response.status).toBe(200)
      expect(response.body.task.title).toBe('Read chapter 4')
    })

    it('returns 404 for an unknown task', async () => {
      const response = await request(app).get('/api/tasks/1234')

      expect(response.status).toBe(404)
    })

    it('rejects a non-numeric id with 400 instead of 404 NaN', async () => {
      const response = await request(app).get('/api/tasks/abc')

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('id must be a positive integer')
    })
  })

  describe('query validation', () => {
    it('rejects an unknown done filter value', async () => {
      const response = await request(app).get('/api/tasks?done=yes')

      expect(response.status).toBe(400)
      expect(response.body.error).toBe('done must be "true" or "false"')
    })
  })
})
