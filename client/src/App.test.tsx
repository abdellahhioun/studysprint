import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const WEATHER = {
  temperature: 10.6,
  feelsLike: 9.8,
  windSpeed: 7.8,
  humidity: 74,
  weatherCode: 3,
  description: 'Overcast',
  minTemperature: 8.5,
  maxTemperature: 15.2,
  observedAt: '2026-12-07T20:45',
  timezone: 'Europe/Paris',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('renders the StudySprint heading with the weather card and an empty task list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url.startsWith('/api/weather')) return json({ weather: WEATHER })
        return json({ tasks: [] })
      }),
    )

    render(<App />)

    expect(screen.getByRole('heading', { name: 'StudySprint' })).toBeInTheDocument()
    expect(await screen.findByText(/Nothing due/)).toBeInTheDocument()
    expect(await screen.findByText('11°C')).toBeInTheDocument()
  })
})
