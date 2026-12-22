import { afterEach, expect, test, vi } from 'vitest'
import type { Forecast } from '../../shared/contract.js'
import { type fetchForecast, ProviderError } from '../providers/openweathermap.js'
import { createForecastRoute } from './forecast.js'

const forecast: Forecast = {
  location: { lat: 52.0567, lon: 5.111 },
  timezone: 'Europe/Amsterdam',
  current: {
    time: '2026-12-22T21:00:00.000Z',
    temperature: 7.58,
    feelsLike: 7.58,
    condition: 'cloudy',
    isDay: false,
    windSpeed: 0.5,
    humidity: 85,
  },
  hourly: [],
  daily: [],
  fetchedAt: '2026-12-22T21:00:00.000Z',
}

function setup() {
  const provider = vi.fn<typeof fetchForecast>().mockResolvedValue(forecast)
  return { provider, route: createForecastRoute(provider) }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test.each([
  '/',
  '/?lat=52',
  '/?lon=5',
  '/?lat=&lon=5',
  '/?lat=abc&lon=5',
  '/?lat=Infinity&lon=5',
  '/?lat=90.1&lon=5',
  '/?lat=52&lon=-180.1',
])('rejects invalid coordinates: %s', async (path) => {
  const { provider, route } = setup()

  const response = await route.request(path)

  expect(response.status).toBe(400)
  expect(await response.json()).toMatchObject({ error: { code: 'INVALID_COORDINATES' } })
  expect(provider).not.toHaveBeenCalled()
})

test('calls the provider once for two identical requests', async () => {
  const { provider, route } = setup()

  const first = await route.request('/?lat=52.0567&lon=5.111')
  const second = await route.request('/?lat=52.0567&lon=5.111')

  expect(first.status).toBe(200)
  expect(await second.json()).toEqual(forecast)
  expect(provider).toHaveBeenCalledOnce()
})

test('rounds coordinates to 2 decimals for the provider and the cache', async () => {
  const { provider, route } = setup()

  await route.request('/?lat=52.0567&lon=5.111')
  await route.request('/?lat=52.0612&lon=5.1088')

  expect(provider).toHaveBeenCalledOnce()
  expect(provider).toHaveBeenCalledWith(52.06, 5.11)
})

test('calls the provider again after 10 minutes', async () => {
  vi.useFakeTimers()
  const { provider, route } = setup()

  await route.request('/?lat=52.0567&lon=5.111')
  vi.advanceTimersByTime(10 * 60 * 1000)
  await route.request('/?lat=52.0567&lon=5.111')

  expect(provider).toHaveBeenCalledTimes(2)
})

test.each([
  ['UPSTREAM_AUTH', 502],
  ['RATE_LIMITED', 503],
  ['UPSTREAM_TIMEOUT', 504],
  ['UPSTREAM_ERROR', 502],
] as const)('maps %s to status %i with a generic message', async (code, status) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const { provider, route } = setup()
  provider.mockRejectedValue(new ProviderError(code, 'internal detail'))

  const response = await route.request('/?lat=52.0567&lon=5.111')

  expect(response.status).toBe(status)
  const body = await response.json()
  expect(body).toMatchObject({ error: { code } })
  expect(JSON.stringify(body)).not.toContain('internal detail')
})
