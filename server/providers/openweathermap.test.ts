import { readFileSync } from 'node:fs'
import { inspect } from 'node:util'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { fetchForecast } from './openweathermap.js'

const FAKE_KEY = 'test-key-that-must-not-leak'

type Page = { data: { dt: number }[] }

function readFixture(name: string): Page {
  return JSON.parse(
    readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), 'utf8'),
  ) as Page
}

const current = readFixture('current.json')
const hourly = readFixture('timeline-1h.json')
const daily = readFixture('timeline-1day.json')

/** Repeats the fixture page, with its timestamps moved to the requested start. */
function pageFrom(page: Page, start: string | null, step: number): Page {
  if (start === null) return page
  return { ...page, data: page.data.map((item, i) => ({ ...item, dt: Number(start) + i * step })) }
}

const fetchMock = vi.fn<typeof fetch>()

type FetchInput = Parameters<typeof fetch>[0]

function toUrl(input: FetchInput): URL {
  return new URL(input instanceof Request ? input.url : input)
}

function requestedUrls(): URL[] {
  return fetchMock.mock.calls.map(([input]) => toUrl(input))
}

beforeEach(() => {
  vi.stubEnv('OWM_API_KEY', FAKE_KEY)
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  fetchMock.mockImplementation((input) => {
    const { pathname, searchParams } = toUrl(input)
    const start = searchParams.get('start')
    if (pathname === '/geo/1.0/reverse') {
      return Promise.resolve(Response.json([{ name: 'Brussels', local_names: { nl: 'Brussel' } }]))
    }
    if (pathname.endsWith('/current')) return Promise.resolve(Response.json(current))
    if (pathname.endsWith('/timeline/1h'))
      return Promise.resolve(Response.json(pageFrom(hourly, start, 3600)))
    if (pathname.endsWith('/timeline/1day'))
      return Promise.resolve(Response.json(pageFrom(daily, start, 86400)))
    return Promise.resolve(new Response(null, { status: 404 }))
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('fetchForecast', () => {
  test('maps the fixtures to the contract', async () => {
    const forecast = await fetchForecast(52.0567, 5.111)

    expect(forecast.location).toEqual({ name: 'Brussel', lat: 52.0567, lon: 5.111 })
    expect(forecast.timezone).toBe('Europe/Amsterdam')
    expect(forecast.current).toEqual({
      time: '2026-12-22T21:06:18.000Z',
      temperature: 7.58,
      feelsLike: 7.58,
      condition: 'cloudy',
      description: 'bewolkt',
      isDay: false,
      windSpeed: 0.5,
      humidity: 85,
    })
    expect(forecast.hourly[0]).toEqual({
      time: '2026-12-22T21:00:00.000Z',
      temperature: 7.58,
      condition: 'cloudy',
      description: 'bewolkt',
      isDay: false,
      precipitationProbability: 0,
    })
    // The fixture page contains both night ("n") and day ("d") icons
    expect(new Set(forecast.hourly.map((hour) => hour.isDay))).toEqual(new Set([true, false]))
    expect(forecast.daily[2]).toEqual({
      date: '2026-12-24',
      temperatureMin: 9.55,
      temperatureMax: 11.47,
      condition: 'rain',
      description: 'lichte regen',
      precipitationProbability: 0.58,
    })
  })

  test('maps a missing precipitation probability to null, not 0', async () => {
    const respond = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation(async (input, init) => {
      const response = await respond(input, init)
      if (!toUrl(input).pathname.includes('/timeline/')) return response
      const page = (await response.json()) as { data: { pop?: number }[] }
      delete page.data[0].pop
      return Response.json(page)
    })

    const forecast = await fetchForecast(52.0567, 5.111)

    expect(forecast.hourly[0].precipitationProbability).toBeNull()
    expect(forecast.hourly[1].precipitationProbability).toBe(0)
    expect(forecast.daily[0].precipitationProbability).toBeNull()
    expect(forecast.daily[1].precipitationProbability).toBe(0.11)
  })

  test('paginates to exactly 48 consecutive hours and 14 consecutive days', async () => {
    const forecast = await fetchForecast(52.0567, 5.111)

    const firstHour = hourly.data[0].dt
    expect(forecast.hourly.map((hour) => Date.parse(hour.time) / 1000)).toEqual(
      Array.from({ length: 48 }, (_, i) => firstHour + i * 3600),
    )
    const firstDay = daily.data[0].dt
    expect(forecast.daily.map((day) => Date.parse(day.date) / 1000)).toEqual(
      Array.from({ length: 14 }, (_, i) => firstDay + i * 86400),
    )
  })

  test('only requests https URLs on the OpenWeatherMap host', async () => {
    await fetchForecast(52.0567, 5.111)

    // 1 current + 3 hourly pages of 20 + 2 daily pages of 10 + 1 place name
    expect(requestedUrls()).toHaveLength(7)
    for (const url of requestedUrls()) {
      expect(url.origin).toBe('https://api.openweathermap.org')
    }
  })

  test.each([
    ['there is no place nearby', () => Promise.resolve(Response.json([]))],
    ['the lookup fails', () => Promise.resolve(new Response(null, { status: 500 }))],
  ])('still returns the forecast when %s', async (_, respondToLookup) => {
    const respond = fetchMock.getMockImplementation()!
    fetchMock.mockImplementation((input, init) =>
      toUrl(input).pathname === '/geo/1.0/reverse' ? respondToLookup() : respond(input, init),
    )

    const forecast = await fetchForecast(52.0567, 5.111)

    expect(forecast.location.name).toBeUndefined()
    expect(forecast.hourly).toHaveLength(48)
  })

  test('stops when a page does not advance', async () => {
    const respond = fetchMock.getMockImplementation()!
    // Ignore the start parameter for the hourly timeline: every page is the first page
    fetchMock.mockImplementation(async (input, init) =>
      toUrl(input).pathname.includes('/timeline/1h') ? Response.json(hourly) : respond(input, init),
    )

    await expect(fetchForecast(52.0567, 5.111)).rejects.toMatchObject({
      name: 'ProviderError',
      code: 'UPSTREAM_ERROR',
    })
    const hourlyRequests = requestedUrls().filter((url) => url.pathname.endsWith('/timeline/1h'))
    expect(hourlyRequests).toHaveLength(2)
  })

  test.each([
    ['UPSTREAM_AUTH', () => Promise.resolve(new Response(null, { status: 401 }))],
    ['RATE_LIMITED', () => Promise.resolve(new Response(null, { status: 429 }))],
    ['UPSTREAM_ERROR', () => Promise.resolve(new Response(null, { status: 500 }))],
    ['UPSTREAM_ERROR', () => Promise.resolve(Response.json({ data: [] }))],
    [
      'UPSTREAM_ERROR',
      (input: FetchInput) => Promise.reject(new TypeError(`fetch failed: ${toUrl(input).href}`)),
    ],
    [
      'UPSTREAM_TIMEOUT',
      (input: FetchInput) =>
        Promise.reject(new DOMException(`Timed out: ${toUrl(input).href}`, 'TimeoutError')),
    ],
  ])('throws %s without leaking the key or URL (case %#)', async (code, respond) => {
    fetchMock.mockImplementation(respond)

    const error = await fetchForecast(52.0567, 5.111).catch((e: unknown) => e)

    expect(error).toMatchObject({ name: 'ProviderError', code })
    // inspect() also covers the stack, the cause and any extra properties
    expect(inspect(error, { depth: null })).not.toContain(FAKE_KEY)
    expect(inspect(error, { depth: null })).not.toContain('api.openweathermap.org')
  })
})
