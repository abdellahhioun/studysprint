import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { createDatabase, type Db } from '../src/db/index.js'

/** Trimmed copy of a real response from api.open-meteo.com/v1/forecast. */
const openMeteoResponse = {
  latitude: 43.3,
  longitude: 5.369999,
  timezone: 'Europe/Paris',
  current_units: { temperature_2m: '°C', wind_speed_10m: 'km/h' },
  current: {
    time: '2026-12-07T20:45',
    interval: 900,
    temperature_2m: 10.6,
    weather_code: 3,
    wind_speed_10m: 7.8,
    relative_humidity_2m: 74,
  },
  daily_units: { temperature_2m_max: '°C', temperature_2m_min: '°C' },
  daily: {
    time: ['2026-12-07'],
    weather_code: [3],
    temperature_2m_max: [15.2],
    temperature_2m_min: [8.5],
  },
}

describe('GET /api/weather', () => {
  let db: Db

  afterEach(() => {
    db?.close()
    vi.unstubAllGlobals()
  })

  it('returns today’s Marseille weather from Open-Meteo', async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify(openMeteoResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    db = createDatabase(':memory:')
    const response = await request(createApp(db)).get('/api/weather')

    expect(response.status).toBe(200)
    expect(response.body.weather).toEqual({
      temperature: 10.6,
      feelsLike: null,
      windSpeed: 7.8,
      humidity: 74,
      weatherCode: 3,
      description: 'Overcast',
      minTemperature: 8.5,
      maxTemperature: 15.2,
      observedAt: '2026-12-07T20:45',
      timezone: 'Europe/Paris',
    })
  })

  it('asks Open-Meteo for Marseille with current and daily fields', async () => {
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response(JSON.stringify(openMeteoResponse), { status: 200 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    db = createDatabase(':memory:')
    await request(createApp(db)).get('/api/weather')

    const requested = new URL(String(fetchMock.mock.calls[0]?.[0]))
    expect(requested.origin).toBe('https://api.open-meteo.com')
    expect(requested.pathname).toBe('/v1/forecast')
    expect(requested.searchParams.get('latitude')).toBe('43.2965')
    expect(requested.searchParams.get('longitude')).toBe('5.3698')
    expect(requested.searchParams.get('timezone')).toBe('Europe/Paris')
    expect(requested.searchParams.get('current')).toContain('weather_code')
    expect(requested.searchParams.get('daily')).toBe('temperature_2m_max,temperature_2m_min')
  })

  it('answers 502 when Open-Meteo fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('upstream boom', { status: 503 })),
    )

    db = createDatabase(':memory:')
    const response = await request(createApp(db)).get('/api/weather')

    expect(response.status).toBe(502)
    expect(response.body.error).toContain('503')
  })

  it('answers 502 when the payload is missing fields', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ current: {} }), { status: 200 })),
    )

    db = createDatabase(':memory:')
    const response = await request(createApp(db)).get('/api/weather')

    expect(response.status).toBe(502)
  })
})
