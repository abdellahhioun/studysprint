import cors from 'cors'
import express from 'express'
import type { Db } from './db.js'

export function createApp(db: Db): express.Express {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    const row = db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined
    res.json({ status: row?.ok === 1 ? 'ok' : 'degraded' })
  })

  return app
}
