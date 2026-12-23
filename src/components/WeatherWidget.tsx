import { useId, useRef } from 'react'
import type { Location } from '../../shared/contract.ts'
import openWeatherLogo from '../assets/openweather-logo.svg'
import { useForecast } from '../hooks/useForecast.ts'
import { useGeolocation } from '../hooks/useGeolocation.ts'
import { useNow } from '../hooks/useNow.ts'
import type { Theme } from '../lib/theme.ts'
import { CurrentWeather } from './CurrentWeather.tsx'
import { ErrorMessage } from './ErrorMessage.tsx'
import { ForecastTabs } from './ForecastTabs.tsx'
import { LoadingSkeleton } from './LoadingSkeleton.tsx'
import { WidgetHeader } from './WidgetHeader.tsx'

/** Reasons why the user does not see the weather for their own location */
const LOCATION_ERRORS: Record<string, string> = {
  denied: 'Je browser geeft je locatie niet door. Sta locatie toe in je instellingen.',
  error: 'Je locatie is niet gevonden. Probeer het opnieuw.',
  'no-forecast': 'Het weer op jouw locatie is niet beschikbaar.',
}

export function WeatherWidget({ theme = 'system' }: { theme?: Theme }) {
  const { location, status, requestLocation, fallBackToDefault } = useGeolocation()
  const { data: forecast, error, refetch } = useForecast(location.lat, location.lon)
  const now = useNow()
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const place = describePlace(location)
  // The default location already has its name in the heading
  const nearbyPlace = location.name ? undefined : forecast?.location.name
  const locationError = LOCATION_ERRORS[status]

  // Without this, a failed request for the user's location would leave no way back
  if (status === 'success' && error && !forecast) fallBackToDefault()

  function getAnnouncement(): string {
    if (status === 'locating') return 'Je locatie wordt opgezocht…'
    if (locationError) {
      return forecast ? `${locationError} Je ziet het weer ${place}.` : locationError
    }
    if (forecast) {
      return `Je ziet nu het weer ${place}${nearbyPlace ? `, in de buurt van ${nearbyPlace}` : ''}.`
    }
    // A failed request is announced by the alert in ErrorMessage
    return error ? '' : `Het weer ${place} wordt geladen…`
  }

  function handleRetry() {
    // The retry button disappears while loading; without this, keyboard focus would be lost
    headingRef.current?.focus()
    void refetch()
  }

  return (
    <section className="weather-widget" data-theme={theme} aria-labelledby={headingId}>
      <WidgetHeader
        place={place}
        nearbyPlace={nearbyPlace}
        forecast={forecast}
        headingId={headingId}
        headingRef={headingRef}
        onUseLocation={requestLocation}
      />

      {/* Always rendered: screen readers only announce changes in an existing live region */}
      <p
        aria-live="polite"
        className={locationError ? 'weather-widget__location-error' : 'visually-hidden'}
      >
        {getAnnouncement()}
      </p>

      {forecast && (
        <>
          <CurrentWeather current={forecast.current} />
          <ForecastTabs forecast={forecast} now={now} />
        </>
      )}
      {!forecast && error && <ErrorMessage code={error.code} onRetry={handleRetry} />}
      {!forecast && !error && <LoadingSkeleton />}

      {/* Required by OpenWeather: this exact text, a link and the logo. See openweathermap.org/faq */}
      <footer className="weather-widget__footer">
        <a
          className="weather-widget__attribution"
          href="https://openweathermap.org/"
          target="_blank"
          rel="noreferrer"
        >
          <span lang="en">Weather data provided by OpenWeather</span>
          <span className="visually-hidden"> (opent in een nieuw tabblad)</span>
          <img
            className="weather-widget__attribution-logo"
            src={openWeatherLogo}
            alt=""
            width="84"
            height="32"
          />
        </a>
      </footer>
    </section>
  )
}

/** "in Nieuwegein", or "op jouw locatie" for a location without a name. */
function describePlace({ name }: Location): string {
  return name ? `in ${name}` : 'op jouw locatie'
}
