import type { Location } from './contract.js'

// Sopra Steria office, Ringwade 1, 3439 LM Nieuwegein.
// Coordinates from OWM zip geocoding (52.0567, 5.111, retrieved 2026-12-22), cut off at 2 decimals.
export const DEFAULT_LOCATION: Location = {
  name: 'Nieuwegein',
  lat: 52.05,
  lon: 5.11,
}
