// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DEFAULT_LOCATION } from '../../shared/config.ts'
import { forecast, NOW } from '../test/forecast.ts'
import { WeatherWidget } from './WeatherWidget.tsx'

const DEFAULT_URL = `/api/forecast?lat=${DEFAULT_LOCATION.lat}&lon=${DEFAULT_LOCATION.lon}`

const fetchMock = vi.fn<typeof fetch>()
const getCurrentPosition = vi.fn<Geolocation['getCurrentPosition']>()

function respondWithForecast() {
  fetchMock.mockImplementation(() => Promise.resolve(Response.json(forecast)))
}

function apiError(code: string): Response {
  return Response.json({ error: { code, message: 'x' } }, { status: 502 })
}

function allowLocation() {
  getCurrentPosition.mockImplementation((onSuccess) =>
    onSuccess({ coords: { latitude: 53.219383, longitude: 6.566502 } } as GeolocationPosition),
  )
}

/** Code 1 is denied, 2 unavailable and 3 timed out */
function failLocation(code: number) {
  getCurrentPosition.mockImplementation((_, onError) =>
    onError?.({ code } as GeolocationPositionError),
  )
}

function renderWidget() {
  // Retry without a delay, to keep the tests fast
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })
  return render(
    <QueryClientProvider client={client}>
      <WeatherWidget />
    </QueryClientProvider>,
  )
}

/** The text without the parts that are hidden from screen readers. */
function getSpokenText(element: HTMLElement): string {
  const copy = element.cloneNode(true) as HTMLElement
  copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())
  return copy.textContent
}

async function clickLocationButton() {
  await userEvent.click(screen.getByRole('button', { name: 'Gebruik mijn locatie' }))
}

beforeEach(() => {
  // Only the date: fake timers would block the waiting functions of Testing Library
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(NOW) })
  vi.stubGlobal('fetch', fetchMock)
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  })
  respondWithForecast()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('forecast', () => {
  test('shows the current weather for the default location', async () => {
    renderWidget()

    expect(await screen.findByText('9°C')).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Weer in Nieuwegein' })).toBeDefined()
    expect(screen.getByText('Half bewolkt')).toBeDefined()
    expect(screen.getByText('19 km/u')).toBeDefined()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([DEFAULT_URL])
  })

  test('credits OpenWeather with the text and link they require', () => {
    renderWidget()

    const link = screen.getByRole('link', { name: /^Weather data provided by OpenWeather/ })
    expect(link.getAttribute('href')).toBe('https://openweathermap.org/')
    expect(link.querySelector('img')).not.toBeNull()
  })

  test('starts the hourly forecast at the current hour', async () => {
    renderWidget()

    const region = await screen.findByRole('region', { name: 'Verwachting per uur' })
    const [current, next] = within(region).getAllByRole('listitem')
    expect(getSpokenText(current)).toBe('Nu: 21°C, bewolkt, kans op neerslag: geen gegevens')
    expect(getSpokenText(next)).toBe('15:00: 22°C, bewolkt, kans op neerslag: 50%')
  })

  test.each([
    ['3 dagen', 3, false],
    ['14 dagen', 14, true], // 13 days from today, plus the note
  ])('shows the days from today under "%s"', async (name, count, hasNote) => {
    renderWidget()
    await userEvent.click(await screen.findByRole('tab', { name }))

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(count)
    expect(getSpokenText(items[0])).toBe(
      'Vandaag: regen, maximaal 6°C, minimaal 1°C, kans op neerslag: 70%',
    )
    expect(getSpokenText(items[1])).toMatch(/^Morgen: /)
    expect(screen.queryByText(/minder betrouwbaar/) !== null).toBe(hasNote)
  })

  test.each(['Per uur', '3 dagen', '14 dagen'])(
    'has no accessibility violations under "%s"',
    async (name) => {
      const { container } = renderWidget()
      await userEvent.click(await screen.findByRole('tab', { name }))

      expect((await axe(container)).violations).toEqual([])
    },
  )
})

describe('location', () => {
  test('only asks for the location after a click, and sends it rounded', async () => {
    allowLocation()
    renderWidget()
    await screen.findByRole('tablist')
    expect(getCurrentPosition).not.toHaveBeenCalled()

    await clickLocationButton()

    expect(await screen.findByText('Je ziet nu het weer op jouw locatie.')).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Weer op jouw locatie' })).toBeDefined()
    expect(fetchMock.mock.lastCall?.[0]).toBe('/api/forecast?lat=53.22&lon=6.57')
  })

  test('shows the nearest place, so users can check their location', async () => {
    allowLocation()
    const location = { ...forecast.location, name: 'Groningen' }
    fetchMock.mockImplementation(() => Promise.resolve(Response.json({ ...forecast, location })))
    renderWidget()
    await screen.findByRole('tablist')
    // The default location does not need it: its name is in the heading
    expect(screen.queryByText(/In de buurt van/)).toBeNull()

    await clickLocationButton()

    expect(await screen.findByText('In de buurt van Groningen')).toBeDefined()
    expect(
      screen.getByText('Je ziet nu het weer op jouw locatie, in de buurt van Groningen.'),
    ).toBeDefined()
  })

  test.each([
    [1, 'Je browser geeft je locatie niet door. Sta locatie toe in je instellingen.'],
    [2, 'Je locatie is niet gevonden. Probeer het opnieuw.'],
    [3, 'Je locatie is niet gevonden. Probeer het opnieuw.'],
  ])('keeps showing Nieuwegein and says why after error code %i', async (code, reason) => {
    failLocation(code)
    renderWidget()
    await screen.findByRole('tablist')

    await clickLocationButton()

    expect(await screen.findByText(`${reason} Je ziet het weer in Nieuwegein.`)).toBeDefined()
    expect(screen.getByRole('tablist')).toBeDefined()
  })

  test('falls back to Nieuwegein when there is no weather for the location', async () => {
    allowLocation()
    fetchMock.mockImplementation((url) =>
      Promise.resolve(url === DEFAULT_URL ? Response.json(forecast) : apiError('UPSTREAM_ERROR')),
    )
    renderWidget()
    await screen.findByRole('tablist')

    await clickLocationButton()

    expect(
      await screen.findByText(
        'Het weer op jouw locatie is niet beschikbaar. Je ziet het weer in Nieuwegein.',
      ),
    ).toBeDefined()
    expect(screen.getByRole('heading', { name: 'Weer in Nieuwegein' })).toBeDefined()
    expect(screen.getByRole('tablist')).toBeDefined()
  })
})

describe('errors', () => {
  test('shows a message for the error code and recovers after a retry', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(apiError('RATE_LIMITED')))
    const { container } = renderWidget()

    expect((await screen.findByRole('alert')).textContent).toMatch(/erg druk/)
    expect((await axe(container)).violations).toEqual([])

    respondWithForecast()
    await userEvent.click(screen.getByRole('button', { name: 'Opnieuw proberen' }))

    // The button is gone, so the focus moves to the heading instead of getting lost
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2 }))
    expect(await screen.findByRole('tablist')).toBeDefined()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('shows a general message when the server cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderWidget()

    expect((await screen.findByRole('alert')).textContent).toMatch(/internetverbinding/)
  })

  test('does not claim to show weather when there is none', async () => {
    failLocation(2)
    fetchMock.mockImplementation(() => Promise.resolve(apiError('UPSTREAM_ERROR')))
    renderWidget()
    await screen.findByRole('alert')

    await clickLocationButton()

    expect(
      await screen.findByText('Je locatie is niet gevonden. Probeer het opnieuw.'),
    ).toBeDefined()
    expect(screen.queryByText(/Je ziet/)).toBeNull()
  })
})
