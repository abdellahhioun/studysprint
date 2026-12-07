import { Router } from 'express'
import { fetchMarseilleWeather, type FetchLike } from '../services/weatherService.js'

export function createWeatherRouter(fetchImpl: FetchLike = fetch): Router {
  const router = Router()

  router.get('/', async (_req, res) => {
    // Open-Meteo is polled at most every 10 minutes; keep the card instant on reload.
    res.set('Cache-Control', 'public, max-age=600')
    res.json({ weather: await fetchMarseilleWeather(fetchImpl) })
  })

  return router
}
