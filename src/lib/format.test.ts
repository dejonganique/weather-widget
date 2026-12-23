import { describe, expect, test } from 'vitest'
import {
  formatDate,
  formatDayLabel,
  formatProbability,
  formatTemperature,
  formatTime,
  formatWindSpeed,
  toDateKey,
} from './format.ts'

// 23:30 UTC is already the next day in Amsterdam, but still the afternoon in Los Angeles
const LATE_EVENING_UTC = '2026-12-22T23:30:00.000Z'

describe('time zones', () => {
  test.each([
    ['Europe/Amsterdam', '00:30', 'woensdag 23 december', '2026-12-23'],
    ['America/Los_Angeles', '15:30', 'dinsdag 22 december', '2026-12-22'],
  ])('formats in %s', (timezone, time, date, dateKey) => {
    expect(formatTime(LATE_EVENING_UTC, timezone)).toBe(time)
    expect(formatDate(LATE_EVENING_UTC, timezone)).toBe(date)
    expect(toDateKey(LATE_EVENING_UTC, timezone)).toBe(dateKey)
  })

  test('takes daylight saving time into account', () => {
    expect(formatTime('2026-07-01T12:00:00.000Z', 'Europe/Amsterdam')).toBe('14:00')
  })
})

describe('formatDayLabel', () => {
  test.each([
    ['2026-12-31', 'Vandaag'],
    ['2027-01-01', 'Morgen'], // also across a year boundary
    ['2027-01-02', 'Zaterdag 2 jan'],
  ])('labels %s as "%s"', (date, label) => {
    expect(formatDayLabel(date, '2026-12-31')).toBe(label)
  })
})

test.each([
  [7.5, '8°C'],
  [-3.6, '-4°C'],
  [-0.4, '0°C'], // not "-0°C"
])('formats %d degrees as %s', (celsius, text) => {
  expect(formatTemperature(celsius)).toBe(text)
})

test('converts wind speed from m/s to km/h', () => {
  expect(formatWindSpeed(5.4)).toBe('19 km/u')
})

describe('formatProbability', () => {
  test('formats a fraction as a percentage', () => {
    expect(formatProbability(0.58)).toEqual({ text: '58%', accessibleText: '58%' })
  })

  test('keeps "no data" and "no rain" apart', () => {
    expect(formatProbability(null)).toEqual({ text: '–', accessibleText: 'geen gegevens' })
    expect(formatProbability(0).text).toBe('0%')
  })
})
