import cors from 'cors'
import express from 'express'
import type { Db } from './db/index.js'
import { errorHandler, notFoundHandler } from './httpError.js'
import { createTasksRouter } from './routes/tasksRoutes.js'
import { createWeatherRouter } from './routes/weatherRoutes.js'

export function createApp(db: Db): express.Express {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined
    res.json({ status: row?.ok === 1 ? 'ok' : 'degraded' })
  })

  app.use('/api/tasks', createTasksRouter(db))
  app.use('/api/weather', createWeatherRouter())

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
