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
import { capitalize } from './format.ts'

type ConditionDisplay = { label: string; icon: string }

const DAY: Record<Condition, ConditionDisplay> = {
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

/** Only the conditions that look different at night. */
const NIGHT: Partial<Record<Condition, ConditionDisplay>> = {
  clear: { label: 'Helder', icon: moon },
  'partly-cloudy': { label: 'Half bewolkt', icon: cloudMoon },
}

/** The Dutch label and icon URL for a condition; days have no `isDay` and count as daytime. */
export function getConditionDisplay({
  condition,
  description,
  isDay = true,
}: {
  condition: Condition
  description?: string
  isDay?: boolean
}): ConditionDisplay {
  if (condition === 'unknown' && description) {
    return { label: capitalize(description), icon: DAY.unknown.icon }
  }
  return (isDay ? undefined : NIGHT[condition]) ?? DAY[condition]
}
