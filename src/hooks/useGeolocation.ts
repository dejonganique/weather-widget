import { useState } from 'react'
import { DEFAULT_LOCATION } from '../../shared/config.ts'
import type { Location } from '../../shared/contract.ts'

/** GeolocationPositionError.PERMISSION_DENIED */
const PERMISSION_DENIED = 1

type GeolocationState = {
  location: Location
  /**
   * `denied`: blocked by the user or the browser; `error`: not found or timed out;
   * `no-forecast`: found, but without weather for it
   */
  status: 'idle' | 'locating' | 'success' | 'denied' | 'error' | 'no-forecast'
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
      // Keep showing the current location
      ({ code }) =>
        setState((current) => ({
          ...current,
          status: code === PERMISSION_DENIED ? 'denied' : 'error',
        })),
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
