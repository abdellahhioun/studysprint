import { Router } from 'express'
import { HttpError } from './httpError.js'

/**
 * Weather Forecast API from Open-Meteo (https://open-meteo.com/en/docs).
 * No API key. `current` gives the observation, `daily` gives today's min/max.
 */
const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

export const MARSEILLE = {
  latitude: 43.2965,
  longitude: 5.3698,
  timezone: 'Europe/Paris',
} as const

export interface WeatherNow {
  temperature: number
  feelsLike: number | null
  windSpeed: number
  humidity: number
  weatherCode: number
  description: string
  minTemperature: number
  maxTemperature: number
  observedAt: string
  timezone: string
}

/** WMO 4677 weather interpretation codes used by Open-Meteo. */
const WMO_DESCRIPTIONS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
}

export function describeWeather(code: number): string {
  return WMO_DESCRIPTIONS[code] ?? 'Unknown conditions'
}

interface OpenMeteoPayload {
  timezone?: string
  current?: {
    time?: string
    temperature_2m?: number
    apparent_temperature?: number
    weather_code?: number
    wind_speed_10m?: number
    relative_humidity_2m?: number
  }
  daily?: {
    temperature_2m_max?: number[]
    temperature_2m_min?: number[]
  }
}

function requireNumber(value: number | undefined, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new HttpError(502, `Weather service returned no ${field}`)
  }
  return value
}

export function parseWeather(payload: OpenMeteoPayload): WeatherNow {
  const current = payload.current
  const max = payload.daily?.temperature_2m_max?.[0]
  const min = payload.daily?.temperature_2m_min?.[0]
  if (!current || typeof max !== 'number' || typeof min !== 'number') {
    throw new HttpError(502, 'Weather service returned an unexpected payload')
  }

  const weatherCode = requireNumber(current.weather_code, 'weather code')

  return {
    temperature: requireNumber(current.temperature_2m, 'temperature'),
    feelsLike: typeof current.apparent_temperature === 'number' ? current.apparent_temperature : null,
    windSpeed: requireNumber(current.wind_speed_10m, 'wind speed'),
    humidity: requireNumber(current.relative_humidity_2m, 'humidity'),
    weatherCode,
    description: describeWeather(weatherCode),
    minTemperature: min,
    maxTemperature: max,
    observedAt: current.time ?? '',
    timezone: payload.timezone ?? MARSEILLE.timezone,
  }
}

export type FetchLike = typeof fetch

export async function fetchMarseilleWeather(fetchImpl: FetchLike = fetch): Promise<WeatherNow> {
  const url = new URL(OPEN_METEO_FORECAST_URL)
  url.searchParams.set('latitude', String(MARSEILLE.latitude))
  url.searchParams.set('longitude', String(MARSEILLE.longitude))
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m',
  )
  url.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min')
  url.searchParams.set('timezone', MARSEILLE.timezone)
  url.searchParams.set('forecast_days', '1')

  const response = await fetchImpl(url)
  if (!response.ok) {
    throw new HttpError(502, `Weather service responded with ${response.status}`)
  }

  return parseWeather((await response.json()) as OpenMeteoPayload)
}

export function createWeatherRouter(fetchImpl: FetchLike = fetch): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    res.json({ weather: await fetchMarseilleWeather(fetchImpl) })
  })

  return router
}
