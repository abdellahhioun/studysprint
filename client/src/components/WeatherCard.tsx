import { useEffect, useState } from 'react'
import { getWeather, type Weather } from '../api'

const ICONS: Record<number, string> = {
  0: '☀️',
  1: '🌤️',
  2: '⛅',
  3: '☁️',
  45: '🌫️',
  48: '🌫️',
  51: '🌦️',
  53: '🌦️',
  55: '🌧️',
  61: '🌧️',
  63: '🌧️',
  65: '🌧️',
  71: '🌨️',
  73: '🌨️',
  75: '❄️',
  80: '🌦️',
  81: '🌧️',
  82: '⛈️',
  95: '⛈️',
  96: '⛈️',
  99: '⛈️',
}

export function WeatherCard() {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false

    getWeather()
      .then((loaded) => {
        if (!cancelled) setWeather(loaded)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <aside className="weather" aria-label="Study weather in Marseille">
      <span className="weather__place">Marseille</span>

      {failed && <span className="weather__status">Weather unavailable</span>}
      {!failed && weather === null && <span className="weather__status">Loading weather…</span>}

      {weather !== null && !failed && (
        <>
          <span className="weather__now">
            <span aria-hidden="true">{ICONS[weather.weatherCode] ?? '🌡️'}</span>
            <span className="weather__temp">{Math.round(weather.temperature)}°C</span>
          </span>
          <span className="weather__status">
            {weather.description} · {Math.round(weather.maxTemperature)}° /{' '}
            {Math.round(weather.minTemperature)}°
          </span>
        </>
      )}
    </aside>
  )
}
