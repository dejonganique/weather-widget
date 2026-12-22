import { expect, test } from 'vitest'
import { mapCondition } from './openweathermap-conditions.js'

test.each([
  [211, 'thunderstorm'],
  [301, 'drizzle'],
  [500, 'rain'],
  [601, 'snow'],
  [701, 'fog'],
  [721, 'fog'],
  [741, 'fog'],
  [781, 'unknown'],
  [800, 'clear'],
  [801, 'partly-cloudy'],
  [802, 'partly-cloudy'],
  [803, 'cloudy'],
  [804, 'cloudy'],
  [999, 'unknown'],
] as const)('maps id %i to %s', (id, condition) => {
  expect(mapCondition(id)).toBe(condition)
})
