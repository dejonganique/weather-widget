import { expect, test } from 'vitest'
import { forecast, NOW } from '../test/forecast.ts'
import { getUpcomingDays, getUpcomingHours, groupHoursByDate } from './forecast.ts'

const { hourly, daily, timezone } = forecast

test('drops past hours, but keeps the current hour', () => {
  const upcoming = getUpcomingHours(hourly, Date.parse(NOW))

  expect(upcoming[0].time).toBe('2026-12-23T13:00:00.000Z')
  expect(upcoming).toHaveLength(47)
})

test('drops the days before today', () => {
  const upcoming = getUpcomingDays(daily, '2026-12-23')

  expect(upcoming[0].date).toBe('2026-12-23')
  expect(upcoming).toHaveLength(13)
})

test('groups hours by the date in the given time zone, not by the UTC date', () => {
  const days = groupHoursByDate(hourly, timezone)

  expect([...days.keys()]).toEqual(['2026-12-23', '2026-12-24', '2026-12-25'])
  // 23:00 UTC is midnight in Amsterdam
  expect(days.get('2026-12-24')?.[0].time).toBe('2026-12-23T23:00:00.000Z')
})
