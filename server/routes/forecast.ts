import { Hono } from 'hono'
import type { ApiError, Forecast } from '../../shared/contract.js'
import {
  fetchForecast,
  ProviderError,
  type ProviderErrorCode,
} from '../providers/openweathermap.js'

const CACHE_TTL_MS = 10 * 60 * 1000

const ERROR_RESPONSES: Record<ProviderErrorCode, { status: 502 | 503 | 504; message: string }> = {
  UPSTREAM_AUTH: { status: 502, message: 'The weather service is currently unavailable.' },
  RATE_LIMITED: { status: 503, message: 'The weather service is busy. Please try again later.' },
  UPSTREAM_TIMEOUT: { status: 504, message: 'The weather service took too long to respond.' },
  UPSTREAM_ERROR: { status: 502, message: 'The weather service is currently unavailable.' },
}

/** Every call creates its own cache; tests can pass in a fake provider. */
export function createForecastRoute(getForecast: typeof fetchForecast = fetchForecast) {
  const cache = new Map<string, { forecast: Forecast; expiresAt: number }>()

  return new Hono().get('/', async (c) => {
    const exactLat = parseCoordinate(c.req.query('lat'), 90)
    const exactLon = parseCoordinate(c.req.query('lon'), 180)
    if (exactLat === null || exactLon === null) {
      const message = 'lat must be between -90 and 90, and lon between -180 and 180.'
      return c.json(apiError('INVALID_COORDINATES', message), 400)
    }

    // Rounding (~1 km) avoids sending the user's exact location to a third party
    // and keeps cached responses consistent
    const lat = roundCoordinate(exactLat)
    const lon = roundCoordinate(exactLon)
    const cacheKey = `${lat},${lon}`
    const cached = cache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) return c.json(cached.forecast)

    try {
      const forecast = await getForecast(lat, lon)
      const now = Date.now()
      // Drop expired entries so the cache does not keep growing
      for (const [key, entry] of cache) {
        if (entry.expiresAt <= now) cache.delete(key)
      }
      cache.set(cacheKey, { forecast, expiresAt: now + CACHE_TTL_MS })
      return c.json(forecast)
    } catch (error) {
      const code = error instanceof ProviderError ? error.code : 'UPSTREAM_ERROR'
      const { status, message } = ERROR_RESPONSES[code]
      console.error(`Forecast request failed: ${code}`)
      return c.json(apiError(code, message), status)
    }
  })
}

/** Returns null when the value is missing, not a finite number or out of range. */
function parseCoordinate(value: string | undefined, max: number): number | null {
  // Number('') is 0, so an empty value has to be rejected explicitly
  if (!value?.trim()) return null
  const number = Number(value)
  return Number.isFinite(number) && Math.abs(number) <= max ? number : null
}

function roundCoordinate(value: number): number {
  return Number(value.toFixed(2))
}

function apiError(code: string, message: string): ApiError {
  return { error: { code, message } }
}
