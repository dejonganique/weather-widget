import type { DailyForecast, HourlyForecast } from '../../shared/contract.ts'
import { toDateKey } from './format.ts'

const HOUR_MS = 60 * 60 * 1000

/** Drops the hours that are over; the current hour started less than an hour ago and stays. */
export function getUpcomingHours(hours: HourlyForecast[], now: number): HourlyForecast[] {
  return hours.filter((hour) => Date.parse(hour.time) + HOUR_MS > now)
}

/** Drops the days before today (YYYY-MM-DD). */
export function getUpcomingDays(days: DailyForecast[], today: string): DailyForecast[] {
  return days.filter((day) => day.date >= today)
}

/** The hours per calendar date (YYYY-MM-DD) in the given time zone, in the original order. */
export function groupHoursByDate(
  hours: HourlyForecast[],
  timezone: string,
): Map<string, HourlyForecast[]> {
  const days = new Map<string, HourlyForecast[]>()
  for (const hour of hours) {
    const date = toDateKey(hour.time, timezone)
    days.set(date, [...(days.get(date) ?? []), hour])
  }
  return days
}
