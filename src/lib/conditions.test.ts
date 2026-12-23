import { describe, expect, test } from 'vitest'
import type { Condition } from '../../shared/contract.ts'
import cloudDrizzle from '../assets/icons/Cloud-Drizzle.svg'
import cloudFog from '../assets/icons/Cloud-Fog.svg'
import cloudLightning from '../assets/icons/Cloud-Lightning.svg'
import cloudMoon from '../assets/icons/Cloud-Moon.svg'
import cloudRain from '../assets/icons/Cloud-Rain.svg'
import cloudSnow from '../assets/icons/Cloud-Snow-Alt.svg'
import cloudSun from '../assets/icons/Cloud-Sun.svg'
import cloud from '../assets/icons/Cloud.svg'
import moon from '../assets/icons/Moon.svg'
import sun from '../assets/icons/Sun.svg'
import { getConditionDisplay } from './conditions.ts'

// A Record, so TypeScript reports an error when a condition is missing here
const EXPECTED: Record<Condition, { label: string; icon: string }> = {
  clear: { label: 'Zonnig', icon: sun },
  'partly-cloudy': { label: 'Half bewolkt', icon: cloudSun },
  cloudy: { label: 'Bewolkt', icon: cloud },
  fog: { label: 'Mist', icon: cloudFog },
  drizzle: { label: 'Motregen', icon: cloudDrizzle },
  rain: { label: 'Regen', icon: cloudRain },
  thunderstorm: { label: 'Onweer', icon: cloudLightning },
  snow: { label: 'Sneeuw', icon: cloudSnow },
  unknown: { label: 'Onbekend', icon: cloud },
}

const NIGHT_EXPECTED: typeof EXPECTED = {
  ...EXPECTED,
  clear: { label: 'Helder', icon: moon },
  'partly-cloudy': { label: 'Half bewolkt', icon: cloudMoon },
}

describe.each([
  ['day', true, EXPECTED],
  ['night', false, NIGHT_EXPECTED],
])('by %s', (_, isDay, expected) => {
  test.each(Object.keys(expected) as Condition[])(
    '%s has the right label and icon',
    (condition) => {
      expect(getConditionDisplay({ condition, isDay })).toEqual(expected[condition])
    },
  )
})

test('counts a forecast without isDay as daytime', () => {
  expect(getConditionDisplay({ condition: 'clear' }).label).toBe('Zonnig')
})

test('only uses the API description for an unknown condition', () => {
  expect(getConditionDisplay({ condition: 'unknown', description: 'zandstorm' }).label).toBe(
    'Zandstorm',
  )
  expect(getConditionDisplay({ condition: 'rain', description: 'lichte regen' }).label).toBe(
    'Regen',
  )
})
