import { useState } from 'react'
import { DEFAULT_LOCATION } from '../../shared/config.ts'
import type { Location } from '../../shared/contract.ts'

type GeolocationState = {
  location: Location
  /** `error`: no location found; `no-forecast`: found, but without weather for it */
  status: 'idle' | 'locating' | 'success' | 'error' | 'no-forecast'
}

/** Starts at the default location; only asks for permission when `requestLocation` is called. */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    location: DEFAULT_LOCATION,
    status: 'idle',
  })

  function requestLocation() {
    setState((current) => ({ ...current, status: 'locating' }))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setState({
          location: { lat: round(coords.latitude), lon: round(coords.longitude) },
          status: 'success',
        }),
      // Denied, unavailable or timed out: keep showing the current location
      () => setState((current) => ({ ...current, status: 'error' })),
      { timeout: 10_000, maximumAge: 10 * 60 * 1000 },
    )
  }

  /** For when there is no weather for the user's location. */
  function fallBackToDefault() {
    setState({ location: DEFAULT_LOCATION, status: 'no-forecast' })
  }

  return { ...state, requestLocation, fallBackToDefault }
}

/** 2 decimals (~1 km), so the exact location never leaves the browser. */
function round(coordinate: number): number {
  return Number(coordinate.toFixed(2))
}
