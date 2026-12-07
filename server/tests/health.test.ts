import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createDatabase, type Db } from '../src/db/index.js'

describe('GET /api/health', () => {
  let db: Db

  afterEach(() => {
    db?.close()
  })

  it('reports the API and database are up', async () => {
    db = createDatabase(':memory:')
    const response = await request(createApp(db)).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ status: 'ok' })
  })
})
