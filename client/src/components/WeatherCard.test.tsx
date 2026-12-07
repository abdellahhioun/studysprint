import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch } from '../test/fetchMock'
import { WeatherCard } from './WeatherCard'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('WeatherCard', () => {
  it('shows the mocked Marseille forecast', async () => {
    mockFetch({
      body: {
        weather: {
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
        },
      },
    })

    render(<WeatherCard />)

    expect(await screen.findByText('11°C')).toBeInTheDocument()
    expect(screen.getByText('Overcast · 15° / 9°')).toBeInTheDocument()
    expect(screen.getByText('Marseille')).toBeInTheDocument()
  })

  it('degrades quietly when the weather API fails', async () => {
    mockFetch({ status: 502, body: { error: 'Weather service responded with 503' } })

    render(<WeatherCard />)

    expect(await screen.findByText('Weather unavailable')).toBeInTheDocument()
    expect(screen.queryByText(/°C/)).not.toBeInTheDocument()
  })
})
