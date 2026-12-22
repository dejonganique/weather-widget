import type { Condition } from '../../shared/contract.js'

/** Maps an OpenWeatherMap condition id to our provider-independent condition. */
export function mapCondition(id: number): Condition {
  if (id >= 200 && id < 300) return 'thunderstorm'
  if (id >= 300 && id < 400) return 'drizzle'
  if (id >= 500 && id < 600) return 'rain'
  if (id >= 600 && id < 700) return 'snow'
  // Mist, haze and fog; the other 7xx ids (smoke, dust, tornado…) stay unknown
  if (id === 701 || id === 721 || id === 741) return 'fog'
  if (id === 800) return 'clear'
  if (id === 801 || id === 802) return 'partly-cloudy'
  if (id === 803 || id === 804) return 'cloudy'
  return 'unknown'
}
