import type { DailyForecast, Forecast, HourlyForecast } from '../../shared/contract.ts'

/** Wednesday 14:20 in Amsterdam: use this as the current time in tests. */
export const NOW = '2026-12-23T13:20:00.000Z'

const HOUR_MS = 60 * 60 * 1000
const FIRST_HOUR = Date.parse('2026-12-23T12:00:00.000Z') // one hour before the current hour
const FIRST_DAY = Date.parse('2026-12-22T00:00:00.000Z') // yesterday

const hourly = Array.from({ length: 48 }, (_, i): HourlyForecast => ({
  time: new Date(FIRST_HOUR + i * HOUR_MS).toISOString(),
  temperature: i + 20, // different from the current temperature
  condition: 'cloudy',
  isDay: true,
  precipitationProbability: i === 1 ? null : 0.5,
}))

const daily = Array.from({ length: 14 }, (_, i): DailyForecast => ({
  date: new Date(FIRST_DAY + i * 24 * HOUR_MS).toISOString().slice(0, 10),
  temperatureMin: i,
  temperatureMax: i + 5,
  condition: 'rain',
  precipitationProbability: 0.7,
}))

export const forecast: Forecast = {
  location: { lat: 52.06, lon: 5.11 },
  timezone: 'Europe/Amsterdam',
  current: {
    time: NOW,
    temperature: 9.4,
    feelsLike: 6.2,
    condition: 'partly-cloudy',
    isDay: true,
    windSpeed: 5.4,
    humidity: 82,
  },
  hourly,
  daily,
  fetchedAt: NOW,
}
