import { useQuery } from '@tanstack/react-query'
import type { ApiError, Forecast } from '../../shared/contract.ts'

const STALE_TIME_MS = 10 * 60 * 1000

/** A failed request; `code` is the ApiError code, or UNKNOWN when there is no valid response. */
export class ForecastError extends Error {
  readonly code: string

  constructor(code: string) {
    super(`Forecast request failed: ${code}`)
    this.name = 'ForecastError'
    this.code = code
  }
}

export function useForecast(lat: number, lon: number) {
  return useQuery<Forecast, ForecastError>({
    queryKey: ['forecast', lat, lon],
    queryFn: ({ signal }) => fetchForecast(lat, lon, signal),
    staleTime: STALE_TIME_MS,
    retry: 1,
  })
}

async function fetchForecast(lat: number, lon: number, signal: AbortSignal): Promise<Forecast> {
  try {
    const response = await fetch(`/api/forecast?lat=${lat}&lon=${lon}`, { signal })
    if (response.ok) return (await response.json()) as Forecast
    const body = (await response.json()) as ApiError
    throw new ForecastError(body.error.code)
  } catch (error) {
    // Offline, or a response that is not our JSON (e.g. from a proxy)
    throw error instanceof ForecastError ? error : new ForecastError('UNKNOWN')
  }
}
