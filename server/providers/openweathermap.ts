import type {
  CurrentWeather,
  DailyForecast,
  Forecast,
  HourlyForecast,
} from '../../shared/contract.js'
import { mapCondition } from './openweathermap-conditions.js'

const BASE_URL = 'https://api.openweathermap.org/'
const TIMEOUT_MS = 8_000
/** Shorter, because the forecast waits for the place name */
const PLACE_TIMEOUT_MS = 3_000
const HOUR_SECONDS = 3_600
const DAY_SECONDS = 86_400
const HOURLY_COUNT = 48
const DAILY_COUNT = 14
/** Safety limit per timeline; 48 hours normally take 3 pages and 14 days take 2. */
const MAX_PAGES = 5

export type ProviderErrorCode =
  'UPSTREAM_AUTH' | 'RATE_LIMITED' | 'UPSTREAM_TIMEOUT' | 'UPSTREAM_ERROR'

/** Never put the key, the request URL or the original error in here: this may be logged. */
export class ProviderError extends Error {
  readonly code: ProviderErrorCode

  constructor(code: ProviderErrorCode, message: string) {
    super(message)
    this.name = 'ProviderError'
    this.code = code
  }
}

type OwmWeather = { id: number; description: string; icon: string }

type OwmCurrent = {
  dt: number
  temp: number
  feels_like: number
  humidity: number
  wind_speed: number
  weather: OwmWeather[]
}

/** OWM sometimes omits `pop`, the precipitation probability. */
type OwmHour = { dt: number; temp: number; pop?: number; weather: OwmWeather[] }

type OwmDay = {
  dt: number
  temp: { min: number; max: number }
  pop?: number
  weather: OwmWeather[]
}

/** `next` and `prev` are left out on purpose: they use http:// and contain the key. */
type OwmPage<T> = { timezone: string; data: T[] }

type OwmPlace = { name: string; local_names?: { nl?: string } }

export async function fetchForecast(lat: number, lon: number): Promise<Forecast> {
  const [current, hourly, daily, name] = await Promise.all([
    fetchPage<OwmCurrent>('current', lat, lon),
    fetchTimeline<OwmHour>('timeline/1h', lat, lon, HOUR_SECONDS, HOURLY_COUNT),
    fetchTimeline<OwmDay>('timeline/1day', lat, lon, DAY_SECONDS, DAILY_COUNT),
    fetchPlaceName(lat, lon),
  ])

  return {
    location: { name, lat, lon },
    timezone: current.timezone,
    current: mapCurrent(current.data[0]),
    hourly: hourly.map(mapHour),
    daily: daily.map(mapDay),
    fetchedAt: new Date().toISOString(),
  }
}

/** Fetches consecutive pages until there are `count` items, or throws after MAX_PAGES. */
async function fetchTimeline<T extends { dt: number }>(
  path: string,
  lat: number,
  lon: number,
  stepSeconds: number,
  count: number,
): Promise<T[]> {
  const items: T[] = []
  let lastDt: number | undefined

  for (let page = 0; page < MAX_PAGES; page++) {
    const start = lastDt === undefined ? undefined : lastDt + stepSeconds
    const { data } = await fetchPage<T>(path, lat, lon, start)
    if (lastDt !== undefined && data[0].dt <= lastDt) {
      throw new ProviderError(
        'UPSTREAM_ERROR',
        'OpenWeatherMap returned a page that does not advance',
      )
    }

    items.push(...data)
    if (items.length >= count) return items.slice(0, count)
    lastDt = data[data.length - 1].dt
  }

  throw new ProviderError('UPSTREAM_ERROR', 'OpenWeatherMap returned too few items')
}

/** Fetches one page; the returned page always has at least one item. */
async function fetchPage<T>(
  path: string,
  lat: number,
  lon: number,
  start?: number,
): Promise<OwmPage<T>> {
  const page = await fetchJson<OwmPage<T>>(`data/4.0/onecall/${path}`, {
    lat,
    lon,
    units: 'metric',
    lang: 'nl',
    ...(start !== undefined && { start }),
  })
  if (!Array.isArray(page.data) || page.data.length === 0) {
    throw new ProviderError('UPSTREAM_ERROR', 'OpenWeatherMap returned no data')
  }
  return page
}

/** The nearest place, in Dutch if possible. Undefined at sea, or when the lookup fails. */
async function fetchPlaceName(lat: number, lon: number): Promise<string | undefined> {
  try {
    const params = { lat, lon, limit: 1 }
    const [place] = await fetchJson<OwmPlace[]>('geo/1.0/reverse', params, PLACE_TIMEOUT_MS)
    return place?.local_names?.nl ?? place?.name
  } catch {
    // The name is only an extra: never let it stop the forecast
    return undefined
  }
}

async function fetchJson<T>(
  path: string,
  params: Record<string, string | number>,
  timeoutMs = TIMEOUT_MS,
): Promise<T> {
  const key = process.env.OWM_API_KEY
  if (!key) throw new ProviderError('UPSTREAM_AUTH', 'OWM_API_KEY is not configured')

  const url = new URL(path, BASE_URL)
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value))
  url.searchParams.set('appid', key)

  let status: number
  let body: T | undefined
  try {
    // A redirect could send the key to another host or over http, so refuse it
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
    })
    status = response.status
    if (response.ok) body = (await response.json()) as T
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      throw new ProviderError('UPSTREAM_TIMEOUT', 'OpenWeatherMap did not respond in time')
    }
    throw new ProviderError('UPSTREAM_ERROR', 'OpenWeatherMap request failed')
  }

  if (status === 401) {
    throw new ProviderError('UPSTREAM_AUTH', 'OpenWeatherMap rejected the API key')
  }
  if (status === 429) {
    throw new ProviderError('RATE_LIMITED', 'OpenWeatherMap rate limit reached')
  }
  if (!body) {
    throw new ProviderError('UPSTREAM_ERROR', `OpenWeatherMap responded with status ${status}`)
  }
  return body
}

function mapCurrent(item: OwmCurrent): CurrentWeather {
  const [weather] = item.weather
  return {
    time: toIso(item.dt),
    temperature: item.temp,
    feelsLike: item.feels_like,
    condition: mapCondition(weather.id),
    description: weather.description,
    isDay: isDayIcon(weather.icon),
    windSpeed: item.wind_speed,
    humidity: item.humidity,
  }
}

function mapHour(item: OwmHour): HourlyForecast {
  const [weather] = item.weather
  return {
    time: toIso(item.dt),
    temperature: item.temp,
    condition: mapCondition(weather.id),
    description: weather.description,
    isDay: isDayIcon(weather.icon),
    precipitationProbability: item.pop ?? null,
  }
}

function mapDay(item: OwmDay): DailyForecast {
  const [weather] = item.weather
  return {
    date: toIso(item.dt).slice(0, 10),
    temperatureMin: item.temp.min,
    temperatureMax: item.temp.max,
    condition: mapCondition(weather.id),
    description: weather.description,
    precipitationProbability: item.pop ?? null,
  }
}

function toIso(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toISOString()
}

/** OWM icons end with "d" by day and "n" by night, e.g. "04n". */
function isDayIcon(icon: string): boolean {
  return icon.endsWith('d')
}
